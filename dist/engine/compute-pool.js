import {WorkerClient} from './worker-client.js';
import {deviceBudget,deviceHints} from '../device-budget.js';
import {normalizeParallelism,parallelismBudget} from '../gpu-settings.js';
import {normalizeAllocation,refinementWorkers,nextAllocatedWork} from '../compute-allocation.js';

const scanWorkerLimit=2;
function taskAffinity(action,query) {
  if(action==='predictResources')return 'resources';
  if(action==='predictSpawn')return 'spawn';
  if(action!=='predictStructures')return;
  if(query.verifyStructure)return 'verification';
  if(query.structureGroup==='dungeons')return 'dungeons';
  if(query.dimension==='overworld'&&!query.structureGroup){
    // An ungrouped export can run the cave scan; ordinary visible structures can also call predictSpawn.
    if(!query.excludedKinds?.includes('VANILLA_SPAWNER_DUNGEON'))return 'dungeons';
    if(!query.excludedKinds?.includes('WORLD_SPAWN'))return 'spawn';
  }
}

// Each client has its own Worker/module graph, Java state and existing caches.
// Workers serialize their own requests; never parallelize one mutable engine.
export class ComputePool {
  constructor(createClient,{getHints=deviceHints,now=()=>performance.now(),idleTimeoutMs=60000,getRegistry}={}) {
    createClient??=({primary})=>new WorkerClient(undefined,{primary,startupTimeoutMs:primary?0:15000,waitForReady:true,getRegistry});
    if(!Number.isFinite(idleTimeoutMs)||idleTimeoutMs<1000)throw Error('Invalid idle worker timeout');
    this.idleTimeoutMs=idleTimeoutMs;this.idleSince=new WeakMap();
    this.warmTasks=new WeakMap();
    this.releasePrimaryWhenIdle=deviceBudget(getHints()).compactMemory;
    this.allocation=0;
    Object.assign(this,{createClient,getHints,now,clients:[],states:new Map(),queue:[],jobs:new Set(),running:new Map(),costs:new Map(),startupMs:0,parallelism:1,computeLevel:0,epoch:0,adaptiveLimit:Infinity,reason:null,handledFailures:new WeakSet()});
    this.addClient();
  }
  get effectiveParallelism(){return Math.min(this.parallelism,this.adaptiveLimit,parallelismBudget(this.getHints()));}
  get dungeonConcurrency() {
    const {hardwareConcurrency,deviceMemory,coarsePointer}=this.getHints();
    // This is the look-ahead only. pump() keeps a single structure slot until
    // the terrain queue clears, even if that changes in the middle of a scan.
    return this.effectiveParallelism>=2 && hardwareConcurrency>=4 && deviceMemory>=8 && !coarsePointer ? scanWorkerLimit : 1;
  }
  addClient() {
    // Slow pack loading must not destroy the only engine. Auxiliary startup
    // still has a deadline, since healthy workers can take over its work.
    this.sleeping=false;
    const started=this.now(),client=this.createClient({primary:!this.clients.some(c=>!c.failure&&!c.closed)});this.clients.push(client);
    client.onGpuComputeStatus=state=>{
      if(!this.clients.includes(client))return;
      this.states.set(client,state);this.reportStatus();
    };
    client.onReady=()=>{if(this.clients.includes(client)){
      this.startupMs=Math.max(this.startupMs,this.now()-started);this.idleSince.set(client,this.now());this.reportCapacity();this.pump();this.scheduleIdleTrim();
    }};
    client.onFailure=error=>this.workerFailed(client,error);
    try {if(this.computeLevel)client.setGpuCompute(this.computeLevel);}
    catch(error){this.clients.pop();this.states.delete(client);client.close();throw error;}
    return client;
  }
  reportCapacity() {
    if(this.closed)return;
    const healthy=this.clients.filter(c=>!c.failure&&!c.closed),budget=parallelismBudget(this.getHints());
    this.onParallelismStatus?.({requested:this.parallelism,effective:this.effectiveParallelism,sleeping:!!this.sleeping,
      started:healthy.length,ready:healthy.filter(c=>c.isReady!==false).length,
      draining:Math.max(0,healthy.length-this.effectiveParallelism),
      allocation:this.allocation,refinement:refinementWorkers(Math.max(1,Math.min(healthy.filter(c=>c.isReady!==false).length,this.effectiveParallelism)),this.allocation),
      reason:this.reason||(budget<this.parallelism?'device':null)});
  }
  constrain(reason) {
    this.adaptiveLimit=Math.min(this.adaptiveLimit,Math.max(1,this.clients.filter(c=>!c.failure&&!c.closed).length));
    this.reason=reason;this.retire();this.reportStatus();
  }
  workerFailed(client,error) {
    if(!this.clients.includes(client)||this.handledFailures.has(client))return;
    this.handledFailures.add(client);
    this.constrain(error?.message==='WORKER_STARTUP_TIMEOUT'?'timeout':'worker');
    // Let rejected in-flight requests rejoin the queue before redispatching.
    queueMicrotask(()=>this.pump());
  }
  reportStatus() {
    const values=this.clients.filter(c=>!c.failure).slice(0,this.effectiveParallelism).map(c=>this.states.get(c)||'idle');
    const failed=values.filter(v=>['failed','unavailable','lost'].includes(v));
    const working=['active','ready','starting'].find(state=>values.includes(state));
    this.onGpuComputeStatus?.(!this.computeLevel?'off':failed.length&&working?'partial':working||failed[0]||'idle');
    this.reportCapacity();
  }
  setParallelism(value) {
    this.parallelism=normalizeParallelism(value);this.retire();this.reportStatus();this.pump();
  }
  setAllocation(value) {this.allocation=normalizeAllocation(value);this.reportCapacity();this.pump();}
  setMapLoading(loading) {
    if(this.mapLoading===!!loading)return;
    this.mapLoading=!!loading;this.pump();
  }
  holdRefinement(signal) {
    this.refinementHolds??=new Set();const token={};this.refinementHolds.add(token);
    const release=()=>{this.refinementHolds.delete(token);signal?.removeEventListener('abort',release);this.pump();};
    if(signal?.aborted)release();else signal?.addEventListener('abort',release,{once:true});
    return release;
  }
  setPaused(paused) {
    this.paused=!!paused;
    if(!this.paused){this.retire();this.reportCapacity();this.pump();}
    else this.trimIdleWorkers();
  }
  retryCapacity() {
    if(this.closed)return;
    this.adaptiveLimit=Infinity;this.reason=null;
    if(!this.clients.some(c=>!c.failure&&!c.closed))try{this.addClient();}catch{this.constrain('startup');return;}
    this.reportStatus();this.pump();
  }
  retire() {
    let retained=0;
    this.clients=this.clients.filter(c=>{
      if(c.failure||retained++>=this.effectiveParallelism) {
        if(!c.pending.size){this.states.delete(c);c.close();return false;}
      }
      return true;
    });
  }
  scheduleIdleTrim() {
    clearTimeout(this.idleTimer);
    if(this.closed)return;
    const idle=this.clients.filter(c=>!c.failure&&c.isReady!==false&&!c.pending.size&&!this.running.has(c)&&this.idleSince.has(c));
    if(!idle.length)return;
    const deadlines=idle.filter(c=>c!==this.clients[0]).map(c=>this.idleSince.get(c)+this.idleTimeoutMs);
    if(this.releasePrimaryWhenIdle && idle.length===this.clients.length && (this.paused || !this.queue.some(job=>!job.done)))
      deadlines.push(Math.max(...idle.map(c=>this.idleSince.get(c)))+this.idleTimeoutMs);
    if(!deadlines.length)return;
    const delay=Math.max(1000,Math.min(...deadlines)-this.now());
    this.idleTimer=setTimeout(()=>this.trimIdleWorkers(),delay);this.idleTimer.unref?.();
  }
  trimIdleWorkers() {
    if(this.paused||!this.queue.some(job=>!job.done)){
      const expired=c=>this.idleSince.has(c)&&this.now()-this.idleSince.get(c)>=this.idleTimeoutMs;
      const sleep=this.releasePrimaryWhenIdle && this.clients.length>0 && this.clients.every(c=>
        !c.failure && c.isReady!==false && !c.pending.size && !this.running.has(c) && expired(c));
      this.clients=this.clients.filter((c,index)=>{
        if(sleep || (index&&!c.pending.size&&!this.running.has(c)&&(this.paused||(c.isReady!==false&&expired(c))))){
          this.states.delete(c);c.close();return false;
        }
        return true;
      });
      if(sleep)this.sleeping=true;
    }
    this.reportStatus();this.scheduleIdleTrim();
  }
  setGpuCompute(value) {
    this.computeLevel=value===true?3:[3,4].includes(value)?value:0;
    for(const c of [...this.clients])if(!c.failure){this.states.set(c,this.computeLevel?'idle':'off');
      try{c.setGpuCompute(this.computeLevel);}catch(error){c.fail(error);}}
    this.reportStatus();
  }
  reset(options) {
    this.epoch++;for(const job of this.jobs)this.finish(job,new Error('CANCELLED'));
    this.queue=[];for(const c of this.clients)c.reset(options);this.retire();this.reportCapacity();
  }
  async retryPacks(query,{onRegistryReady,...options}) {
    if(this.changingRegistry)throw Error('CANCELLED');
    if(!this.clients.some(c=>!c.failure&&!c.closed))this.retryCapacity();
    const clients=this.clients.filter(c=>!c.failure&&!c.closed);
    if(!clients.length)throw Error('无法重建计算线程，请重试或刷新页面');
    // A new helper would read the previous registry. Hold dispatch until every
    // worker, including draining ones, and the page agree on the new palette.
    const installing=Array.isArray(query?.descriptors), epoch=this.epoch;
    if(installing)this.changingRegistry=true;
    try {
      const results=await Promise.all(clients.map(c=>c.request('retryPacks',query,options)));
      const errors=[...new Map(results.flat().map(e=>[e.id,e])).values()];
      if(installing) {
        if(epoch!==this.epoch || options.signal?.aborted || this.closed)throw Error('CANCELLED');
        const failure=errors.find(e=>e.id==='registry');
        if(failure)throw Error(failure.error);
        onRegistryReady?.(query.descriptors);
      }
      return errors;
    } catch(error) {
      if(installing && !this.closed) {
        // Some workers may already have registered the new indices. Start
        // fresh from the page's last committed registry on the next request.
        for(const client of this.clients)client.close();
        this.clients=[];
        this.states.clear();
        this.sleeping=true;
      }
      throw error;
    } finally {
      if(installing)this.changingRegistry=false;
      for(const c of clients)if(!c.pending.size&&!this.running.has(c))this.idleSince.set(c,this.now());
      this.retire();this.reportCapacity();this.pump();this.scheduleIdleTrim();
    }
  }
  async request(action,query,options={}) {
    if(this.closed)throw new Error('CANCELLED');
    if(options.signal?.aborted)throw new Error('CANCELLED');
    if(action==='retryPacks')return this.retryPacks(query,options);
    const key=[action,query.seed,query.dimension,Math.floor((query.x??query.bounds?.minX??0)/512),Math.floor((query.z??query.bounds?.minZ??0)/512)].join('/');
    let hash=0;for(const c of key)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
    return new Promise((resolve,reject)=>{
      const job={action,query,options,hash,epoch:this.epoch,resolve,reject,priority:[0,1,2].includes(options.priority)?options.priority:2};
      job.affinity=taskAffinity(action,query);
      job.interactive=action==='predictSpawn'||(action==='predictStructures'&&!!query.verifyStructure)
        ||(action==='predictResources'&&!!query.verifyPoint);
      job.scan=!job.interactive&&(job.affinity==='resources'||job.affinity==='dungeons');
      job.workClass=action==='sampleBiomes'&&options.workClass==='refine'?'refine':'coverage';
      job.abort=()=>{this.finish(job,new Error('CANCELLED'));this.pump();};
      options.signal?.addEventListener('abort',job.abort,{once:true});
      this.jobs.add(job);this.queue.push(job);this.pump();
    });
  }
  finish(job,error,result) {
    if(job.done)return;
    job.done=true;this.jobs.delete(job);job.options.signal?.removeEventListener('abort',job.abort);
    if(error)job.reject(error);else job.resolve(result);
  }
  worthStarting(readyCount,jobs=this.queue) {
    let work=0;
    for(const job of jobs) {
      // A clipped or shifted room scan can reuse a ready helper, but cold
      // terrain startup typically costs more than replaying the new edge.
      if(job.affinity==='dungeons' && job.query.dungeonReuse?.length)continue;
      const cost=this.costs.get(this.costKey(job));
      if(cost===undefined)return true; // Permit gradual discovery for a new workload.
      work+=cost*Math.max(1,Math.min(1024,Number(job.options.remainingBlocks)||1));
    }
    // Expansion must have a chance to help before warm workers drain the queue.
    // Never retire warm caches merely because the current batch is cheap.
    return work/Math.max(1,readyCount)>this.startupMs;
  }
  costKey(job) {
    return `${job.action}/${job.query.dimension}/${job.query.config?.overworldGenerator||''}/${job.action==='sampleBiomes'?(job.query.preview?'preview':job.workClass):job.query.structureGroup||''}`;
  }
  pump() {
    if(this.closed||this.paused||this.pumping||this.changingRegistry)return;
    this.pumping=true;
    try {
      this.queue=this.queue.filter(job=>!job.done).sort((a,b)=>a.priority-b.priority);
      if (this.sleeping && this.queue.length) {
        try {this.addClient();this.reportStatus();} catch {this.constrain('startup');}
      }
      while(this.queue.length) {
        const candidates=this.clients.filter(c=>!c.failure&&!c.closed).slice(0,this.effectiveParallelism);
        if(!candidates.length){for(const job of this.queue)this.finish(job,new Error('没有可用的计算线程，请刷新页面'));this.queue=[];break;}
        const ready=candidates.filter(c=>c.isReady!==false);
        const idle=ready.filter(c=>!c.pending.size&&!this.running.has(c));
        // Keep heavy scan caches on the primary and at most one helper.
        const scanIdle=ready.slice(0,scanWorkerLimit).filter(c=>idle.includes(c));
        const active=[...this.running.values()];
        const terrainBusy=this.mapLoading||active.some(job=>job.action==='sampleBiomes')||this.queue.some(job=>job.action==='sampleBiomes');
        const structureLimit=terrainBusy?1:Math.min(4,this.effectiveParallelism);
        const structures=active.filter(job=>job.options.viewportStructure&&job.query.structureGroup!=='seed').length;
        const eligible=this.queue.filter(job=>(!job.scan||scanIdle.length||candidates.length<scanWorkerLimit)
          &&!(this.refinementHolds?.size&&job.workClass==='refine')
          &&(!job.options.viewportStructure||job.query.structureGroup==='seed'||structures<structureLimit));
        if(!eligible.length)break;
        if(idle.length) {
          // A clicked navigation action should not wait for every visible terrain tile.
          // Finish the active replay first, preserving its mutable state and caches.
          const navigation=eligible.findIndex(job=>job.interactive);
          const seed=eligible.findIndex(job=>job.query.structureGroup==='seed'&&job.priority===0);
          // At one worker, alternate full structure checks and terrain batches;
          // a persistent high-priority structure queue must not starve refinement.
          const terrain=this.effectiveParallelism===1&&terrainBusy&&this.lastViewportWork==='structure'
            ?eligible.findIndex(job=>job.action==='sampleBiomes'):-1;
          const selected=navigation>=0?navigation:seed>=0?seed:terrain>=0?terrain:nextAllocatedWork(eligible,active,Math.max(1,ready.length),this.allocation);
          const index=this.queue.indexOf(eligible[selected]);
          const [job]=this.queue.splice(index,1);
          const available=job.scan?scanIdle:idle;
          const preferred=job.affinity ? available.find(c=>this.warmTasks.get(c)?.has(job.affinity))
            : candidates[job.hash%candidates.length];
          const client=available.includes(preferred)?preferred:available[0];
          this.idleSince.delete(client);
          if(job.options.viewportStructure)this.lastViewportWork='structure';
          else if(job.action==='sampleBiomes')this.lastViewportWork='terrain';
          this.running.set(client,job);void this.execute(client,job);continue;
        }
        // Keep unassigned work here: a ready worker can take it immediately,
        // instead of waiting behind another worker's initialization or job.
        if(candidates.length<this.effectiveParallelism&&ready.length===candidates.length&&
            (eligible.some(job=>job.interactive)||this.worthStarting(candidates.length,eligible))) {
          try{this.addClient();this.reportCapacity();continue;}
          catch{this.constrain('startup');}
        }
        break;
      }
    } finally {this.pumping=false;}
  }
  async execute(client,job) {
    const started=this.now();
    try {
      const result=await client.request(job.action,job.query,job.options);
      if(!job.done) {
        if(job.affinity) {
          let warm=this.warmTasks.get(client);
          if(!warm)this.warmTasks.set(client,warm=new Set());
          warm.add(job.affinity);
          // A full overworld batch may have run both cave and spawn replay.
          if(job.affinity==='dungeons'&&!job.query.structureGroup&&!job.query.excludedKinds?.includes('WORLD_SPAWN'))
            warm.add('spawn');
        }
        const key=this.costKey(job),elapsed=Math.max(0,this.now()-started),previous=this.costs.get(key);
        this.costs.set(key,previous===undefined?elapsed:(previous+elapsed)/2);
        if(this.costs.size>256)this.costs.delete(this.costs.keys().next().value);
      }
      this.finish(job,null,result);
    }
    catch(error) {
      if(client.failure&&!job.done&&job.epoch===this.epoch&&!job.options.signal?.aborted&&!this.closed) {
        this.workerFailed(client,error);this.queue.push(job);
      } else this.finish(job,error);
    } finally {
      this.running.delete(client);this.idleSince.set(client,this.now());this.retire();this.reportCapacity();this.pump();
      if(this.paused)this.trimIdleWorkers();else this.scheduleIdleTrim();
    }
  }
  close() {
    clearTimeout(this.idleTimer);
    this.closed=true;this.epoch++;for(const job of this.jobs)this.finish(job,new Error('CANCELLED'));
    this.queue=[];const clients=this.clients;this.clients=[];this.states.clear();for(const c of clients)c?.close();
  }
}
