import { biomeRegistry } from "./catalog.js";
import { workerDirectory } from "./packs.js";
import { restoreOreDisplay } from "./ore-display.js";

function paletteIndices(keys) {
  return Uint16Array.from(keys, key => {
    const biome = biomeRegistry.get(key);
    if (!biome) throw new Error(`页面缺少生物群系 ${key}，请刷新页面`);
    return biome.index;
  });
}

// Keep this worker's module graph alive across requests. World switches
// cancel requests rather than downloading a potentially newer implementation.
export class WorkerClient {
  constructor(
    createWorker = (options,url) => new Worker(url,options),
    {primary=true,startupTimeoutMs=0,waitForReady=false,getRegistry}={},
  ) {
    const url = new URL('./worker.js',import.meta.url);
    if (!primary) url.searchParams.set('role','auxiliary');
    this.worker = createWorker({type:'module', name:getRegistry?'page-registry-v2':''},url);
    this.pending = new Map();
    this.epoch = 0;
    this.nextId = 0;
    this.computeRevision=0;
    this.isReady=!waitForReady&&startupTimeoutMs===0;
    if(startupTimeoutMs>0)this.startupTimer=setTimeout(()=>this.fail(new Error('WORKER_STARTUP_TIMEOUT')),startupTimeoutMs);
    this.worker.onmessage = ({ data }) => this.receive(data);
    this.worker.onerror = () => this.fail(new Error('计算线程失败，请刷新页面重试'));
    if(getRegistry) {
      Promise.resolve().then(getRegistry).then(
        descriptors=>({action:'initPacks',workerDirectory:workerDirectory(descriptors)}),
        error=>({action:'initPacks',error:String(error?.message||error)}),
      ).then(message=>{
        if(!this.closed&&!this.failure)this.worker.postMessage(message);
      }).catch(error=>this.fail(error));
    }
  }
  fail(error) {
    if(this.failure||this.closed)return;
    clearTimeout(this.startupTimer);this.failure=error;this.cancel(error);
    this.onFailure?.(error);this.onGpuComputeStatus?.('failed');
  }
  cancel(error = new Error("CANCELLED")) {
    for (const request of this.pending.values()) {request.cleanup?.();request.reject(error);}
    this.pending.clear();
  }
  reset({releaseTerrain=false}={}) {
    this.cancel();
    const message = {action:"reset", epoch:++this.epoch};
    if (releaseTerrain) message.releaseTerrain = true;
    this.worker.postMessage(message);
  }
  setGpuCompute(value) {
    const level=value===true?3:[3,4].includes(value)?value:0;
    this.worker.postMessage({action:'gpuCompute',enabled:level>=3,level,revision:++this.computeRevision});
  }
  request(action, query, {signal,priority=2} = {}) {
    if(this.closed)return Promise.reject(new Error('CANCELLED'));
    if (this.failure) return Promise.reject(this.failure);
    if (signal?.aborted) return Promise.reject(new Error('CANCELLED'));
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const abort=()=>{
        if(!this.pending.delete(id))return;
        cleanup();reject(new Error('CANCELLED'));
        this.worker.postMessage({action:'cancel',id,epoch:this.epoch});
      };
      const cleanup=()=>signal?.removeEventListener('abort',abort);
      this.pending.set(id, { resolve, reject, action, cleanup });
      signal?.addEventListener('abort',abort,{once:true});
      try {
        const message = { id, epoch: this.epoch, action, query, priority };
        if (action === 'retryPacks' && query?.descriptors) {
          const {descriptors,...options} = query;
          message.query = {...options,workerDirectory:workerDirectory(descriptors)};
        }
        if (action === 'predictResources' && query?.mode === 'ORES' && !query.verifyPoint) message.oreDisplayProtocol = 1;
        if (action === "sampleBiomes") message.paletteProtocol = 1;
        this.worker.postMessage(message);
      } catch (error) {
        cleanup();
        this.pending.delete(id);
        reject(error);
      }
    });
  }
  receive(data) {
    if(this.closed||this.failure)return;
    if (data.type === "biomePalette") {
      // A worker can publish its palette with a tile that has since been cancelled.
      this.palette = Array.isArray(data.keys) && data.keys.length === data.version
        ? { version: data.version, keys: data.keys }
        : undefined;
      return;
    }
    if(data.type==='ready') {
      if(!this.isReady){clearTimeout(this.startupTimer);this.isReady=true;this.onReady?.();}
      return;
    }
    if(data.type==='gpuCompute') {
      if(data.revision===this.computeRevision)this.onGpuComputeStatus?.(data.state);
      return;
    }
    if (data.epoch !== this.epoch) return;
    const request = this.pending.get(data.id);
    if (!request) return;
    request.cleanup?.();
    this.pending.delete(data.id);
    try {
      if (data.error) throw new Error(data.error);
      if (request.action === "sampleBiomes" && data.result !== null) {
        const result = data.result;
        if (!(result instanceof Uint16Array)) throw new Error("地图数据格式与页面不一致，请刷新页面");
        let indices;
        if (this.palette && this.palette.version === data.paletteVersion) {
          indices = this.palette.indices ??= paletteIndices(this.palette.keys);
        } else if (Array.isArray(data.palette)) {
          indices = paletteIndices(data.palette);
        } else {
          throw new Error("地图调色板与页面不一致，请刷新页面");
        }
        // Ownership of this buffer transferred from the worker.
        for (let i = 0; i < result.length; i++) {
          const index = result[i];
          if (index >= indices.length) throw new Error("地图包含未声明的生物群系索引");
          result[i] = indices[index];
        }
        request.resolve(result);
      } else if (request.action === 'predictResources' && data.oreDisplays) {
        request.resolve(restoreOreDisplay(data.result,data.oreDisplays));
      } else request.resolve(data.result);
    } catch (error) {
      request.reject(error);
    }
  }
  close() {
    this.closed=true;clearTimeout(this.startupTimer);
    this.cancel();
    this.worker.terminate();
  }
}
