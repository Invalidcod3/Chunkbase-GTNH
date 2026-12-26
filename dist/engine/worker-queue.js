// Each worker owns one mutable generator. Finish its active call before starting the next.
export function createWorkerQueue(execute, reply, releaseTerrain = () => {}) {
  let epoch = 0, pending = [], active = null, draining = false;
  let releasePending = false;

  async function drain() {
    draining = true;
    try {
      while (pending.length || releasePending) {
        if (releasePending) {
          releasePending = false;
          await releaseTerrain();
          continue;
        }
        const job = pending.shift();
        const controller = new AbortController();
        active = {id:job.id, controller};
        try {
          const result = await execute(job, controller.signal);
          if (!controller.signal.aborted) reply(job, {result});
        } catch (error) {
          if (!controller.signal.aborted) reply(job, {error:error.message});
        } finally {
          active = null;
        }
        // Let incoming cancel, reset and higher-priority messages run between jobs.
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    } finally {
      draining = false;
    }
  }

  return function schedule(message) {
    if (message.action === 'reset') {
      epoch = message.epoch;
      pending = [];
      active?.controller.abort();
      if (message.releaseTerrain === true) {
        releasePending = true;
        if (!draining) void drain();
      }
      return;
    }
    if ((message.epoch ?? epoch) !== epoch) return;
    if (message.action === 'cancel') {
      pending = pending.filter(job => job.id !== message.id);
      if (active && active.id === message.id) active.controller.abort();
      return;
    }
    const priority = [0,1,2].includes(message.priority) ? message.priority : 2;
    pending.push({...message, epoch, priority});
    pending.sort((a,b) => a.priority - b.priority);
    if (!draining) void drain();
  };
}
