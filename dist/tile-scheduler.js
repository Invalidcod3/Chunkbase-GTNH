import {nextAllocatedWork} from './compute-allocation.js';

const maxAttempts = 3;

export function visibleTiles(bounds, step) {
  const size = 128 * step, tiles = new Map();
  for (let tz = Math.floor(bounds.minZ / size); tz <= Math.floor((bounds.maxZ - 1) / size); tz++) {
    for (let tx = Math.floor(bounds.minX / size); tx <= Math.floor((bounds.maxX - 1) / size); tx++) {
      const key = `${step}:${tx}:${tz}`;
      tiles.set(key,{key,tx,tz,step});
    }
  }
  return tiles;
}

export class TileScheduler {
  #active = new Map();
  #failures = new Map();

  constructor({load, invalidate, onError}) {
    this.load = load;
    this.invalidate = invalidate;
    this.onError = onError;
  }

  get pendingCount() { return this.#active.size; }

  cancel(keep) {
    for (const [key,job] of this.#active) {
      if (keep?.has(key)) continue;
      this.#active.delete(key);
      job.controller.abort();
    }
  }

  clearFailures(keep) {
    for (const [key,failure] of this.#failures) {
      if (keep?.has(key)) continue;
      clearTimeout(failure.timer);
      this.#failures.delete(key);
    }
  }

  update(visible, tiles, {x, z, preview, concurrency = 4, workers = 1, allocation = 0}) {
    this.cancel(visible);
    this.clearFailures(visible);
    const todo = [], now = Date.now();
    let remaining = 0, previews = 0, failed = 0;
    for (const job of visible.values()) {
      const tile = tiles.get(job.key);
      if (tile && !tile.preview) continue;
      remaining++;
      if (tile?.preview) previews++;
      const failure = this.#failures.get(job.key);
      if (failure?.attempts === maxAttempts) { failed++; continue; }
      if (this.#active.has(job.key) || (failure && now < failure.retryAfter)) continue;
      const size = 128 * job.step;
      todo.push({...job, workClass:tile ? 'refine' : 'coverage',
        preview:preview && !tile && !failure && job.step < 256,
        distance:Math.hypot(job.tx * size - x, job.tz * size - z)});
    }
    todo.sort((a,b) => Number(b.preview) - Number(a.preview) || a.distance - b.distance);
    const running = [...this.#active.values()];
    while (todo.length && running.length < concurrency) {
      const index = nextAllocatedWork(todo,running,workers,allocation);
      const [job] = todo.splice(index,1);
      running.push(job);
      this.#run(job);
    }
    return {total:visible.size,remaining,previews,failed};
  }

  async #run(job) {
    const {key,workClass} = job, controller = new AbortController();
    this.#active.set(key,{controller,workClass});
    clearTimeout(this.#failures.get(key)?.timer);
    try {
      await this.load(job,controller.signal);
      if (!controller.signal.aborted) this.#failures.delete(key);
    } catch (error) {
      if (controller.signal.aborted || error?.message === 'CANCELLED') return;
      const attempts = (this.#failures.get(key)?.attempts ?? 0) + 1;
      const delay = 250 * 2 ** attempts;
      const timer = attempts < maxAttempts ? setTimeout(this.invalidate, delay) : undefined;
      this.#failures.set(key,{attempts,retryAfter:Date.now() + delay,timer});
      this.onError(error);
    } finally {
      // A replacement world or viewport may already own the same key.
      if (this.#active.get(key)?.controller === controller) {
        this.#active.delete(key);
        this.invalidate();
      }
    }
  }
}
