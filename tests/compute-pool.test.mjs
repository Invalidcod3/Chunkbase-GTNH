import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import {bindComputeControls} from '../dist/compute-controls.js';
import {readAllocation} from '../dist/compute-allocation.js';
import {ComputePool} from '../dist/engine/compute-pool.js';
import {WorkerClient} from '../dist/engine/worker-client.js';
import {sampleBiomes} from '../dist/engine/native.js';
import {registerPackBiomes} from '../dist/engine/packs.js';
import {GPU_MODES,gpuModeAtLevel,gpuLevelForMode,gpuComputeLevel,readGpuPreference,writeGpuPreference,readParallelism,writeParallelism,normalizeParallelism,parallelismBudget,readParallelismSelection,writeParallelismSelection} from '../dist/gpu-settings.js';

function fixture() {
  const workers=[];
  const pool=new ComputePool(()=>{
    const worker={messages:[],postMessage(data){this.messages.push(data);},terminate(){this.closed=true;}};
    worker.client=new WorkerClient(()=>worker);workers.push(worker);return worker.client;
  });
  const answer=(w,result)=>{const m=w.messages.findLast(m=>m.id);w.onmessage({data:{...m,result}});};
  return {pool,workers,answer};
}
const query={dimension:'end',seed:'123',x:-2048,z:1024,width:32,height:32,step:64};

test('viewport structure work expands immediately when terrain finishes and yields capacity after new terrain arrives',async()=>{
  const {pool,workers,answer}=fixture();pool.setParallelism(4);pool.setMapLoading(true);
  const jobs=Array.from({length:8},()=>pool.request('predictStructures',query,{viewportStructure:true,priority:1}));
  assert.equal(pool.running.size,1);assert.equal(workers.length,1);
  pool.setMapLoading(false);assert.equal(pool.running.size,4);
  pool.setMapLoading(true);
  const terrain=pool.request('sampleBiomes',query,{workClass:'refine',priority:2});
  answer(workers[0],[]);await tickPool();
  assert.equal(pool.running.get(workers[0].client).action,'sampleBiomes');
  for(const worker of workers.slice(1))answer(worker,[]);await tickPool();
  assert.equal([...pool.running.values()].filter(j=>j.options.viewportStructure).length,1);
  answer(workers[0],null);await terrain;pool.setMapLoading(false);
  while(pool.jobs.size){for(const worker of workers)if(worker.client.pending.size)answer(worker,[]);await tickPool();}
  await Promise.all(jobs);pool.close();
});
test('one worker alternates complete structure checks with refinement while seed candidates retain priority',async()=>{
  const {pool,workers,answer}=fixture();pool.setMapLoading(true);
  const jobs=Array.from({length:3},()=>pool.request('predictStructures',query,{viewportStructure:true,priority:1}));
  jobs.push(pool.request('sampleBiomes',query,{priority:2,workClass:'refine'}));
  jobs.push(pool.request('predictStructures',{...query,structureGroup:'seed'},{priority:0,viewportStructure:true}));
  answer(workers[0],[]);await tickPool();assert.equal(pool.running.get(workers[0].client).query.structureGroup,'seed');
  answer(workers[0],[]);await tickPool();assert.equal(pool.running.get(workers[0].client).action,'sampleBiomes');
  while(pool.jobs.size){answer(workers[0],pool.running.get(workers[0].client).action==='sampleBiomes'?null:[]);await tickPool();}
  await Promise.all(jobs);pool.close();
});
const tickPool=()=>new Promise(setImmediate);

function affinityFixture(t,threads) {
  const result=fixture();
  t.after(()=>result.pool.close());
  result.pool.getHints=()=>({hardwareConcurrency:16,deviceMemory:8});
  result.pool.setParallelism(threads);
  return result;
}

function dungeonRegion(pool,minX,maxX,{seed='5',...config}={}) {
  return pool.request('predictStructures',{
    seed,dimension:'overworld',structureGroup:'dungeons',bounds:{minX,maxX,minZ:-256,maxZ:0},
    config:{overworldGenerator:'rwg2-smooth-291',...config},
  },{viewportStructure:true,priority:1});
}

test('dungeon look-ahead respects the device budget, thread selection and live terrain queue',async t=>{
  const {pool,workers,answer}=affinityFixture(t,8);
  assert.equal(pool.dungeonConcurrency,2);
  const desktop=pool.getHints;
  for(const hints of [{deviceMemory:4},{deviceMemory:undefined},{coarsePointer:true},{hardwareConcurrency:3}]){
    pool.getHints=()=>({...desktop(),...hints});
    assert.equal(pool.dungeonConcurrency,1);
  }
  pool.getHints=desktop;pool.setParallelism(1);
  assert.equal(pool.dungeonConcurrency,1);
  pool.setParallelism(2);pool.setMapLoading(true);
  const tasks=[dungeonRegion(pool,-256,0),dungeonRegion(pool,0,256)];
  assert.equal(pool.running.size,1);
  pool.setMapLoading(false);
  assert.equal(pool.running.size,2);
  for(const worker of workers)answer(worker,[]);
  await Promise.all(tasks);
});

test('overlapping dungeon regions do not restart an idle helper just to serve a cached edge',async t=>{
  const {pool,workers,answer}=affinityFixture(t,2);
  pool.addClient();
  pool.setPaused(true);pool.setPaused(false);
  assert.equal(pool.clients.length,1);
  const area={minX:-17,maxX:-1,minZ:-17,maxZ:-1};
  const edge={...query,dimension:'overworld',structureGroup:'dungeons',dungeonReuse:[{area,centres:[]}]};
  const request=()=>pool.request('predictStructures',edge,{viewportStructure:true});
  const first=request(),second=request();
  assert.equal(pool.clients.length,1);
  answer(workers[0],[]);await first;
  assert.equal(workers[0].client.pending.size,1);
  answer(workers[0],[]);await second;
});

test('serial resource and dungeon regions reuse a warm worker across spatial hash boundaries',async t=>{
  const {pool,workers,answer}=affinityFixture(t,4);
  while(workers.length<4)pool.addClient();
  for(const [action,patch] of [
    ['predictResources',{mode:'ORES'}],['predictResources',{mode:'FLUID'}],
    ['predictStructures',{structureGroup:'dungeons'}],['predictSpawn',{}],
    ['predictStructures',{excludedKinds:['VANILLA_SPAWNER_DUNGEON']}],
  ]){
    for(let x=-1024;x<=1024;x+=512){
      const job=pool.request(action,{seed:'5',dimension:'overworld',bounds:{minX:x,minZ:0,maxX:x+256,maxZ:256},...patch});
      assert.equal(pool.running.get(workers[0].client)?.action,action);
      answer(workers[0],[]);await job;
    }
  }
  for(const worker of workers.slice(1))assert.equal(worker.messages.length,0);
});

test('two scan workers bound module copies while navigation, verification and terrain can use free helpers',async t=>{
  const {pool,workers,answer}=affinityFixture(t,8);
  const region={...query,dimension:'overworld',structureGroup:'dungeons'};
  const scans=Array.from({length:6},()=>pool.request('predictStructures',region));
  assert.equal(workers.length,2);assert.equal(pool.running.size,2);
  for(const [action,q] of [
    ['predictStructures',{...region,verifyStructure:{kind:'VANILLA_SPAWNER_DUNGEON'}}],
    ['predictResources',{...query,verifyPoint:true,mode:'ORES'}],['predictSpawn',query],['sampleBiomes',query],
  ]){
    const next=pool.request(action,q);
    assert.equal(pool.running.get(workers[2].client)?.action,action);
    answer(workers[2],action==='sampleBiomes'?null:[]);await next;
  }
  while(pool.jobs.size){
    for(const w of workers.slice(0,2))if(w.client.pending.size)answer(w,[]);
    await tickPool();
  }
  await Promise.all(scans);
  assert.equal(workers.length,3);
});

test('successful resource work on the fallback stays there when the primary becomes idle',async t=>{
  const {pool,workers,answer}=affinityFixture(t,2);
  const busy=pool.request('predictSpawn',query);
  const first=pool.request('predictResources',{...query,mode:'ORES'});
  answer(workers[1],[]);await first;answer(workers[0],{});await busy;
  const second=pool.request('predictResources',{...query,mode:'FLUID'});
  assert.equal(workers[1].client.pending.size,1);answer(workers[1],[]);await second;
});

test('spawn navigation reuses a helper that processed spawn inside a full overworld structure batch',async t=>{
  const {pool,workers,answer}=affinityFixture(t,2);
  const primary=pool.request('sampleBiomes',query);
  const full=pool.request('predictStructures',{seed:'5',dimension:'overworld',bounds:{minX:0,minZ:0,maxX:256,maxZ:256}});
  answer(workers[1],[]);await full;answer(workers[0],null);await primary;
  const spawn=pool.request('predictSpawn',{seed:'5',dimension:'overworld'});
  assert.equal(workers[1].client.pending.size,1);answer(workers[1],{});await spawn;
});

test('scan affinity follows the surviving primary and does not replay a retired point check',async t=>{
  const {pool,workers,answer}=affinityFixture(t,3);
  pool.addClient();pool.addClient();
  const active=pool.request('predictResources',{...query,mode:'ORES'});
  workers[0].onerror();await tickPool();
  assert.equal(pool.clients[0],workers[1].client);
  assert.equal(workers[1].client.pending.size,1);answer(workers[1],['ok']);assert.deepEqual(await active,['ok']);
  const controller=new AbortController();
  const point=pool.request('predictResources',{...query,mode:'ORES',verifyPoint:true},{signal:controller.signal});
  const rejected=assert.rejects(point,/CANCELLED/);
  workers[1].onerror();controller.abort();await rejected;await tickPool();
  assert.equal(workers[2].client.pending.size,0);
});

test('point verification wakes a sleeping pool and a queued scan survives worker replacement',async t=>{
  let now=0;
  const {pool,workers,finish}=controlledPool({hints:{hardwareConcurrency:4,deviceMemory:2},now:()=>now});
  t.after(()=>pool.close());
  const first=pool.request('predictResources',{...query,mode:'ORES'});await finish();await first;
  now+=60001;pool.trimIdleWorkers();assert.equal(pool.clients.length,0);
  const check=pool.request('predictResources',{...query,mode:'ORES',verifyPoint:true});
  const scan=pool.request('predictStructures',{...query,structureGroup:'dungeons'});
  assert.equal(pool.clients[0],workers[1].client);
  await finish();await Promise.all([check,scan]);
  assert.deepEqual(workers[1].messages.filter(m=>m.id).map(m=>m.action),['predictResources','predictStructures']);
});

test('quick structure passes hold refinement across batch gaps, preserve coverage, and release on cancellation',async()=>{
  const {pool,workers,answer}=fixture();const controller=new AbortController();
  const release=pool.holdRefinement(controller.signal);
  const fine=pool.request('sampleBiomes',query,{priority:0,workClass:'refine'});
  assert.equal(pool.running.size,0);
  const cover=pool.request('sampleBiomes',{...query,preview:true},{priority:0});answer(workers[0],null);await cover;
  assert.equal(pool.running.size,0,'microtask gap between structure batches must not start refinement');
  const markers=pool.request('predictStructures',{...query,structureGroup:'seed'},{priority:0});
  answer(workers[0],[]);await markers;assert.equal(pool.running.size,0);
  controller.abort();assert.equal(pool.running.size,1);release();answer(workers[0],null);await fine;pool.close();
});

test('splitting expensive tiles keeps enough remaining work visible to start configured helper workers',async()=>{
  const {pool,workers,answer}=fixture();let clock=0;pool.now=()=>clock;pool.startupMs=100;
  const warm=pool.request('sampleBiomes',query,{workClass:'refine'});clock=2;answer(workers[0],null);await warm;
  pool.setParallelism(4);
  const jobs=Array.from({length:4},()=>pool.request('sampleBiomes',query,{workClass:'refine',remainingBlocks:64}));
  assert.ok(workers.length>1,'small blocks must not masquerade as a finished tiny workload');
  while(pool.jobs.size){for(const w of workers)if(w.client.pending.size)answer(w,null);await new Promise(setImmediate);}
  await Promise.all(jobs);pool.close();
});

test('idle auxiliary engines are released and recreated on demand without closing busy workers or primary caches',async()=>{
  const {pool,workers,answer}=fixture();let now=0;pool.now=()=>now;pool.setParallelism(4);
  const primary=pool.clients[0],jobs=Array.from({length:4},()=>pool.request('predictStructures',query));
  workers.slice(0,3).forEach(w=>answer(w,[]));await Promise.all(jobs.slice(0,3));
  now=59000;pool.trimIdleWorkers();assert.equal(pool.clients.length,4);
  now=61000;pool.trimIdleWorkers();assert.equal(pool.clients.length,2);assert.equal(pool.clients[0],primary);assert.ok(!workers[3].closed);
  answer(workers[3],[]);await jobs[3];now=122000;pool.trimIdleWorkers();assert.equal(pool.clients.length,1);
  assert.equal(pool.parallelism,4);assert.ok(!workers[0].closed);assert.ok(!workers[0].messages.some(m=>m.action==='reset'));
  const next=Array.from({length:4},()=>pool.request('predictStructures',{...query,dimension:'twilight'}));
  assert.equal(pool.clients.length,4);workers.filter(w=>!w.closed).forEach(w=>answer(w,[]));await Promise.all(next);pool.close();
});
test('settings map every slider stop to a real mode, preserve old preferences and clamp invalid parallelism',()=>{
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  for(const [level,mode] of GPU_MODES.entries()) {
    assert.equal(gpuModeAtLevel(String(level)),mode);assert.equal(gpuLevelForMode(mode),level);
    assert.equal(gpuComputeLevel(mode),level>=3?level:0);
    writeGpuPreference(storage,mode);assert.equal(readGpuPreference(storage),mode);
  }
  for(const value of [-1,5,NaN,1.5,'',null,true])assert.equal(gpuModeAtLevel(value),'off');
  for(const n of [1,2,3,4]){writeParallelism(storage,n);assert.equal(readParallelism(storage),n);}
  for(const n of [0,65,-1,1.1,'bad'])assert.equal(normalizeParallelism(n),1);
  assert.equal(readParallelism({getItem(){throw Error();}}),1);
  assert.equal(readGpuPreference(storage),'maximum');
});
test('parallelism defaults to one persistent worker; higher settings distribute pending jobs and inherit GPU level',async()=>{
  const {pool,workers,answer}=fixture();assert.equal(workers.length,1);
  pool.setParallelism(4);pool.setGpuCompute(4);assert.equal(workers.length,1,'lazy creation');
  const jobs=Array.from({length:4},()=>pool.request('predictStructures',query));
  assert.equal(workers.length,4);assert.ok(workers.every(w=>w.client.pending.size===1));
  assert.ok(workers.every(w=>w.messages.some(m=>m.action==='gpuCompute'&&m.level===4)));
  workers.forEach((w,i)=>answer(w,[i]));assert.equal((await Promise.all(jobs)).flat().length,4);
  const primary=workers[0].client;pool.setParallelism(1);
  assert.equal(pool.clients[0],primary);assert.ok(workers.slice(1).every(w=>w.closed));
  assert.equal(workers[0].messages.some(m=>m.action==='reset'),false);pool.close();
});
test('decreasing parallelism drains active workers without cancellation and retains the primary caches',async()=>{
  const {pool,workers,answer}=fixture();pool.setParallelism(4);
  const jobs=Array.from({length:4},()=>pool.request('predictStructures',query));
  pool.setParallelism(1);assert.ok(workers.every(w=>!w.closed));
  workers.forEach((w,i)=>answer(w,[i]));await Promise.all(jobs);
  assert.ok(workers.slice(1).every(w=>w.closed));assert.ok(!workers[0].closed);
  assert.ok(workers.every(w=>!w.messages.some(m=>m.action==='cancel'||m.action==='reset')));pool.close();
});
test('world switches cancel every worker and late responses cannot contaminate new queries',async()=>{
  const {pool,workers,answer}=fixture();pool.setParallelism(3);
  const jobs=Array.from({length:3},()=>pool.request('predictStructures',query));
  const rejected=jobs.map(p=>assert.rejects(p,/CANCELLED/));pool.reset();await Promise.all(rejected);
  assert.ok(workers.every(w=>w.messages.some(m=>m.action==='reset')));
  workers.forEach(w=>answer(w,['old']));
  const next=pool.request('predictStructures',{...query,seed:'456'});
  const active=workers.find(w=>w.client.pending.size);answer(active,['new']);assert.deepEqual(await next,['new']);pool.close();
});
test('GPU status reports partial fallback and recovery reaches all live workers',async()=>{
  const {pool,workers,answer}=fixture(),states=[];pool.onGpuComputeStatus=s=>states.push(s);
  pool.setParallelism(2);const jobs=[pool.request('predictStructures',query),pool.request('predictStructures',query)];
  pool.setGpuCompute(4);
  for(const [i,w] of workers.entries())w.onmessage({data:{type:'gpuCompute',revision:w.client.computeRevision,state:i?'failed':'active'}});
  assert.equal(states.at(-1),'partial');workers.forEach(w=>answer(w,[]));await Promise.all(jobs);
  const retry=pool.request('retryPacks',{});workers.forEach(w=>answer(w,[{id:'same',error:'example'}]));assert.equal((await retry).length,1);
  pool.close();await assert.rejects(pool.request('predictStructures',query),/CANCELLED/);
});
test('registry recovery holds new workers and queued requests until the page has installed its palette',async t=>{
  const {pool,workers,answer}=fixture();
  t.after(()=>pool.close());
  let committed=false;
  const retry=pool.request('retryPacks',{descriptors:[]},{onRegistryReady(){
    assert.equal(workers.length,1);
    assert.equal(pool.running.size,0);
    committed=true;
    pool.reset();
  }});
  pool.setParallelism(4);
  const old=pool.request('sampleBiomes',query);
  const cancelled=assert.rejects(old,/CANCELLED/);
  assert.equal(workers.length,1,'a new helper would inherit the failed registry');
  answer(workers[0],[]);
  await retry;
  await cancelled;
  assert.equal(committed,true);
  const fresh=[pool.request('predictStructures',query),pool.request('predictStructures',query)];
  assert.equal(workers.length,2);
  workers.forEach(w=>answer(w,[]));
  await Promise.all(fresh);
});
test('a partially installed registry cannot leak into the next world after interruption',async t=>{
  const {pool,workers,answer}=fixture();
  t.after(()=>pool.close());
  pool.setParallelism(2);
  const initial=[pool.request('predictStructures',query),pool.request('predictStructures',query)];
  workers.forEach(w=>answer(w,[]));
  await Promise.all(initial);
  const old=workers.slice();
  const retry=pool.request('retryPacks',{descriptors:[]},{onRegistryReady(){assert.fail('interrupted install');}});
  answer(old[0],[]);
  pool.reset();
  const next=pool.request('predictStructures',query);
  await assert.rejects(retry,/CANCELLED/);
  assert.ok(old.every(w=>w.closed));
  answer(workers.at(-1),['native']);
  assert.deepEqual(await next,['native']);
  const recovered=pool.request('retryPacks',{descriptors:[]});
  answer(workers.at(-1),[]);
  assert.deepEqual(await recovered,[]);
});
test('an invalid worker registry leaves the page uncommitted and a later retry uses a fresh worker',async t=>{
  const {pool,workers,answer}=fixture();
  t.after(()=>pool.close());
  const retry=pool.request('retryPacks',{descriptors:[]},{onRegistryReady(){assert.fail('invalid registry');}});
  answer(workers[0],[{id:'registry',error:'invalid palette'}]);
  await assert.rejects(retry,/invalid palette/);
  let ready=false;
  const second=pool.request('retryPacks',{descriptors:[]},{onRegistryReady(){ready=true;}});
  assert.equal(workers.length,2);
  answer(workers[1],[{id:'optional',error:'optional pack failed'}]);
  assert.deepEqual(await second,[{id:'optional',error:'optional pack failed'}]);
  assert.equal(ready,true);
});
test('a failed auxiliary worker falls back to primary, but cancellation or reset never retries obsolete work',async()=>{
  const {pool,workers,answer}=fixture();pool.setParallelism(2);
  const jobs=[pool.request('predictStructures',query),pool.request('predictStructures',query)];
  answer(workers[0],['primary']);workers[1].onerror();await new Promise(setImmediate);
  answer(workers[0],['fallback']);assert.deepEqual((await Promise.all(jobs)).flat().sort(),['fallback','primary']);
  pool.close();
  const other=fixture();other.pool.setParallelism(2);
  const pending=[other.pool.request('predictStructures',query),other.pool.request('predictStructures',query)];
  const rejected=pending.map(p=>assert.rejects(p));other.workers[1].onerror();other.pool.reset();await Promise.all(rejected);
  assert.equal(other.workers[0].messages.filter(m=>m.id).length,1);other.pool.close();
});
test('independent real worker threads produce identical biome data and remain correct across world resets',async t=>{
  const registry=JSON.parse(await readFile(new URL('../dist/packs/registry.json',import.meta.url),'utf8'));
  for(const pack of registry.packs)registerPackBiomes(pack);
  const threads=[];
  const pool=new ComputePool(()=>{
    const thread=new Worker(new URL('./helpers/compute-worker.mjs',import.meta.url));threads.push(thread);
    const adapter={postMessage:m=>thread.postMessage(m),terminate:()=>thread.terminate()};
    const client=new WorkerClient(()=>adapter);
    thread.on('message',data=>adapter.onmessage({data}));thread.on('error',()=>adapter.onerror());return client;
  });
  t.after(async()=>{pool.close();await Promise.all(threads.map(w=>w.terminate()));});
  pool.setParallelism(4);
  const queries=Array.from({length:8},(_,i)=>({...query,x:query.x+i*3072,seed:i%2?'9223372036854775807':'-9223372036854775808'}));
  const result=await Promise.all(queries.map(q=>pool.request('sampleBiomes',q)));
  assert.equal(new Set(threads.map(w=>w.threadId)).size,4);
  for(const [i,data] of result.entries())assert.deepEqual(data,sampleBiomes(queries[i]));
  pool.reset();assert.deepEqual(await pool.request('sampleBiomes',query),sampleBiomes(query));
});
function computeControlsFixture(t, values = new Map()) {
  const runtime = fixture(), {pool} = runtime;
  t.after(()=>pool.close());
  pool.getHints = () => ({hardwareConcurrency:9,deviceMemory:8});
  const storage = {getItem:key=>values.get(key) ?? null, setItem:(key,value)=>values.set(key,value)};
  const elements = new Map();
  const $ = id => {
    if (!elements.has(id)) elements.set(id,{setAttribute(key,value){this[key]=value;}});
    return elements.get(id);
  };
  const custom = $('custom-threads');
  custom.value = '8';
  custom.reportValidity = () => Number.isInteger(Number(custom.value)) && Number(custom.value)>=1 && Number(custom.value)<=64;
  const view = {setGpuMode(mode){
    this.gpuState = {mode, state:'off'};
    this.onGpuStatus(this.gpuState);
  }};
  const controls = bindComputeControls({$,view,pool,storage,getLanguage:()=>'en'});
  controls.restore();
  return {...runtime,$,view,storage};
}

test('GPU and worker sliders preview without applying, while allocation is live and saved on commit',t=>{
  const {pool,$,view,storage} = computeControlsFixture(t);
  const workers = t.mock.method(pool,'setParallelism'), gpu = t.mock.method(pool,'setGpuCompute');
  const allocation = t.mock.method(pool,'setAllocation'), writes = t.mock.method(storage,'setItem');
  $('gpu-rendering').value = '4';
  $('compute-parallelism').value = '3';
  $('gpu-rendering').oninput();
  $('compute-parallelism').oninput();
  assert.equal($('gpu-rendering')['aria-valuetext'],'Extended compute');
  assert.equal($('parallelism-label').textContent,'3 compute workers');
  assert.equal(workers.mock.callCount()+gpu.mock.callCount()+writes.mock.callCount(),0);

  $('gpu-rendering').onchange();
  $('compute-parallelism').onchange();
  assert.equal(gpu.mock.callCount(),1);
  assert.equal(pool.computeLevel,4);
  assert.equal(view.gpuState.mode,'maximum');
  assert.equal(readGpuPreference(storage),'maximum');
  assert.equal(workers.mock.callCount(),1);
  assert.equal(pool.parallelism,3);
  assert.equal(readParallelismSelection(storage).threads,3);

  $('compute-allocation').value = '50';
  $('compute-allocation').oninput();
  assert.equal(view.allocation,50);
  assert.equal($('allocation-label').textContent,'Clarity preference 50%');
  assert.equal(readAllocation(storage),0);
  $('compute-allocation').onchange();
  assert.equal(allocation.mock.callCount(),1);
  assert.equal(readAllocation(storage),50);
  $('compute-allocation').value = '75';
  $('compute-allocation').onchange();
  assert.equal(view.allocation,75);
  assert.equal(readAllocation(storage),75);
});

test('an invalid custom draft cannot replace the previous count when a preset is saved and restored',t=>{
  const values = new Map([['amidst-compute-parallelism-v1','8']]);
  const {pool,$} = computeControlsFixture(t,values);
  assert.equal(Number($('compute-parallelism').value),5);
  assert.equal(pool.parallelism,8);
  const custom = $('custom-threads');
  custom.value = '12';
  custom.onchange();
  for (const draft of ['', '2.5', '65']) {
    custom.value = draft;
    custom.oninput();
    custom.onchange();
    assert.equal(pool.parallelism,12);
    assert.equal(custom.value,draft);
    assert.equal(values.get('amidst-compute-custom-v1'),'12');
  }
  $('compute-parallelism').value = '2';
  $('compute-parallelism').onchange();
  assert.equal(pool.parallelism,2);
  assert.equal(Number(custom.value),12);
  const reloaded = computeControlsFixture(t,values);
  assert.equal(reloaded.pool.parallelism,2);
  assert.equal(Number(reloaded.$('custom-threads').value),12);
  reloaded.$('compute-parallelism').value = '5';
  reloaded.$('compute-parallelism').onchange();
  assert.equal(reloaded.pool.parallelism,12);
});

test('blocked preference storage still permits changing settings and keeping the last valid custom count in memory',t=>{
  const blocked = () => { throw Error('Storage unavailable'); };
  const {pool,$} = computeControlsFixture(t,{get:blocked,set:blocked});
  const custom = $('custom-threads'), slider = $('compute-parallelism');
  slider.value = '5';
  custom.value = '6';
  slider.onchange();
  assert.equal(pool.parallelism,6);
  custom.value = '';
  custom.onchange();
  slider.value = '1';
  slider.onchange();
  slider.value = '5';
  slider.onchange();
  assert.equal(pool.parallelism,6);
  assert.equal(Number(custom.value),6);
});

test('completed regions with unchanged capacity do not invalidate the map between published frames',async t=>{
  const {pool,workers,answer,view} = computeControlsFixture(t);
  pool.setParallelism(1);
  pool.setAllocation(0);
  view.dirty=false;
  for(const action of ['predictStructures','predictResources']){
    const pending=pool.request(action,query);
    answer(workers[0],[]);
    await pending;
    assert.equal(view.dirty,false);
  }
  pool.setAllocation(50);
  assert.equal(view.allocation,50);
  assert.equal(view.dirty,true);
  view.dirty=false;
  pool.reportCapacity();
  assert.equal(view.dirty,false);
});

test('changing the worker target in settings expands queued work and drains busy workers on a reduction',async t=>{
  const {pool,workers,answer,view,$} = computeControlsFixture(t);
  const slider = $('compute-parallelism');
  slider.value = '1';
  slider.onchange();
  const jobs = Array.from({length:4},()=>pool.request('predictStructures',query));
  slider.value = '4';
  slider.oninput();
  assert.equal(workers.length,1);
  slider.onchange();
  assert.equal(pool.running.size,4);
  assert.equal(view.allocationWorkers,4);
  slider.value = '1';
  slider.onchange();
  assert.equal(view.allocationWorkers,1);
  assert.match($('parallelism-status').textContent,/Draining 3/);
  workers.forEach(worker=>answer(worker,[]));
  await Promise.all(jobs);
  assert.equal(pool.clients.length,1);
  assert.equal(pool.clients[0],workers[0].client);
  assert.ok(workers.every(worker=>!worker.messages.some(m=>m.action==='cancel'||m.action==='reset')));
});

test('mixed queues reserve refinement capacity, adjust live, lend unused slots and keep the total worker cap',async()=>{
  const {pool,workers,answer}=fixture();pool.setParallelism(4);pool.setAllocation(50);
  const jobs=[],submit=workClass=>jobs.push(pool.request('sampleBiomes',query,{workClass}).catch(error=>error.message));
  for(let i=0;i<4;i++)submit('coverage'); // Empty quality queue lends all slots.
  assert.equal(pool.running.size,4);assert.ok([...pool.running.values()].every(j=>j.workClass==='coverage'));
  for(let i=0;i<4;i++){submit('refine');submit('coverage');}
  const respond=w=>answer(w,new Uint16Array(query.width*query.height));
  respond(workers[0]);respond(workers[1]);await new Promise(setImmediate);
  assert.equal([...pool.running.values()].filter(j=>j.workClass==='refine').length,2);
  pool.setAllocation(100);respond(workers[2]);await new Promise(setImmediate);
  assert.equal([...pool.running.values()].filter(j=>j.workClass==='refine').length,3);
  assert.equal(pool.clients.length,4);assert.equal(pool.parallelism,4);
  assert.ok(workers.every(w=>!w.messages.some(m=>m.action==='reset'||m.action==='cancel')));
  pool.setAllocation(0);respond(workers[3]);await new Promise(setImmediate);
  pool.reset();await Promise.all(jobs);pool.close();
});

test('custom selection survives reload even below five workers, without changing legacy presets',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  writeParallelism(storage,4);assert.deepEqual(readParallelismSelection(storage),{level:4,custom:8,threads:4});
  for(const n of [1,2,8,32,64]) {
    writeParallelismSelection(storage,5,n);assert.deepEqual(readParallelismSelection(storage),{level:5,custom:n,threads:n});
  }
  writeParallelismSelection(storage,3,32);assert.deepEqual(readParallelismSelection(storage),{level:3,custom:32,threads:3});
  assert.equal(parallelismBudget({hardwareConcurrency:16,deviceMemory:8}),15);
  assert.equal(parallelismBudget({hardwareConcurrency:16,deviceMemory:2}),1);
  assert.equal(parallelismBudget({hardwareConcurrency:16,deviceMemory:4}),2);
  assert.equal(parallelismBudget({hardwareConcurrency:1}),1);
  assert.equal(parallelismBudget({}),4);
});

function controlledPool({failureAt=Infinity,startupTimeoutMs=0,primaryTimeoutMs=0,hints={hardwareConcurrency:65,deviceMemory:8},now=()=>performance.now()}={}) {
  const workers=[],statuses=[];let attempts=0,failAt=failureAt;
  const pool=new ComputePool(()=>{
    if(++attempts===failAt)throw new Error('Worker allocation failed');
    const w={messages:[],postMessage(m){this.messages.push(m);},terminate(){this.closed=true;}};
    w.client=new WorkerClient(()=>w,{startupTimeoutMs:workers.length?startupTimeoutMs:primaryTimeoutMs});workers.push(w);return w.client;
  },{getHints:()=>hints,now});
  pool.onParallelismStatus=s=>statuses.push(s);
  const finish=async()=>{
    for(let n=0;n<100&&pool.jobs.size;n++) {
      for(const w of workers)if(!w.closed) {
        w.onmessage({data:{type:'ready'}});
        for(const m of w.messages.filter(m=>m.id&&m.action!=='cancel'))w.onmessage({data:{...m,result:[]}});
      }
      await new Promise(setImmediate);
    }
    assert.equal(pool.jobs.size,0,'all central and in-flight jobs finished');
  };
  return {pool,workers,statuses,finish,attempts:()=>attempts,allow:()=>failAt=Infinity};
}
test('a low-memory pool releases its last idle engine and resumes queued work on demand',async t=>{
  let now=0;
  const {pool,workers,finish,statuses}=controlledPool({hints:{hardwareConcurrency:8,deviceMemory:2},now:()=>now});
  t.after(()=>pool.close());
  pool.setParallelism(8);
  pool.setGpuCompute(3);
  const busy=pool.request('predictStructures',query);
  now=120000;pool.trimIdleWorkers();
  assert.equal(pool.clients.length,1,'an active query keeps its engine');
  await finish();await busy;
  now+=59999;pool.trimIdleWorkers();assert.equal(pool.clients.length,1);
  now++;pool.trimIdleWorkers();
  assert.equal(pool.clients.length,0);assert.equal(workers[0].closed,true);
  assert.equal(statuses.at(-1).sleeping,true);assert.equal(pool.parallelism,8);
  pool.setPaused(true);
  const work=pool.request('predictStructures',query);
  const abort=new AbortController(), cancelled=pool.request('predictStructures',query,{signal:abort.signal});
  abort.abort();await assert.rejects(cancelled,/CANCELLED/);
  assert.equal(workers.length,1);
  pool.setPaused(false);
  assert.equal(workers.length,2);assert.equal(pool.clients.length,1);
  assert.ok(workers[1].messages.some(m=>m.action==='gpuCompute'&&m.level===3));
  assert.equal(statuses.at(-1).sleeping,false);
  await finish();assert.deepEqual(await work,[]);
});

test('a failed restart after idle can be retried without respawning on every request',async t=>{
  let now=0;
  const h=controlledPool({failureAt:2,hints:{hardwareConcurrency:2},now:()=>now});
  t.after(()=>h.pool.close());
  const first=h.pool.request('predictStructures',query);await h.finish();await first;
  now=61000;h.pool.trimIdleWorkers();
  await assert.rejects(h.pool.request('predictStructures',query),/没有可用/);
  await assert.rejects(h.pool.request('predictStructures',query),/没有可用/);
  assert.equal(h.attempts(),2);
  h.allow();h.pool.retryCapacity();
  const retry=h.pool.request('predictStructures',query);await h.finish();assert.deepEqual(await retry,[]);
});

test('custom requests above four use the device budget and can distribute eight independent jobs',async()=>{
  const h=controlledPool({hints:{hardwareConcurrency:9,deviceMemory:8}});h.pool.setParallelism(32);
  const jobs=Array.from({length:12},()=>h.pool.request('predictStructures',query));
  assert.equal(h.workers.length,8);assert.equal(h.pool.parallelism,32);assert.equal(h.pool.effectiveParallelism,8);
  assert.equal(h.statuses.at(-1).reason,'device');await h.finish();await Promise.all(jobs);h.pool.close();
});
test('creation failure latches the available capacity and retries the query without retry storms',async()=>{
  const h=controlledPool({failureAt:3});h.pool.setParallelism(32);
  const jobs=Array.from({length:12},()=>h.pool.request('predictStructures',query));
  assert.equal(h.attempts(),3);assert.equal(h.pool.effectiveParallelism,2);assert.equal(h.statuses.at(-1).reason,'startup');
  h.pool.setParallelism(64);jobs.push(h.pool.request('predictStructures',query));assert.equal(h.attempts(),3);
  h.allow();h.pool.retryCapacity();jobs.push(h.pool.request('predictStructures',query));assert.equal(h.workers.length,jobs.length);
  await h.finish();await Promise.all(jobs);h.pool.close();
});
test('at most one auxiliary worker starts until its module graph becomes ready',async()=>{
  const h=controlledPool({startupTimeoutMs:1000});h.pool.setParallelism(16);
  const jobs=Array.from({length:8},()=>h.pool.request('predictStructures',query));
  assert.equal(h.workers.length,2);assert.equal(h.statuses.at(-1).ready,1);
  h.workers[1].onmessage({data:{type:'ready'}});
  jobs.push(h.pool.request('predictStructures',query));assert.equal(h.workers.length,3);
  assert.equal(h.statuses.at(-1).started-h.statuses.at(-1).ready,1);
  h.workers[2].onmessage({data:{type:'ready'}});await h.finish();await Promise.all(jobs);h.pool.close();
});
test('startup timeout releases the worker, falls back, ignores late readiness and waits for explicit retry',async()=>{
  const h=controlledPool({startupTimeoutMs:15});h.pool.setParallelism(16);
  const jobs=[h.pool.request('predictStructures',query),h.pool.request('predictStructures',query)];
  await new Promise(r=>setTimeout(r,30));
  assert.equal(h.pool.effectiveParallelism,1);assert.equal(h.statuses.at(-1).reason,'timeout');assert.ok(h.workers[1].closed);
  h.workers[1].onmessage({data:{type:'ready'}});jobs.push(h.pool.request('predictStructures',query));assert.equal(h.workers.length,2);
  await h.finish();await Promise.all(jobs);h.pool.close();
});
test('runtime worker loss shrinks capacity and queued queries migrate once to a healthy worker',async()=>{
  const h=controlledPool();h.pool.setParallelism(8);
  const jobs=Array.from({length:8},()=>h.pool.request('predictStructures',query));
  h.workers[4].onerror();await new Promise(setImmediate);
  assert.equal(h.pool.effectiveParallelism,7);assert.equal(h.statuses.at(-1).reason,'worker');
  jobs.push(h.pool.request('predictStructures',query));assert.equal(h.attempts(),8);
  await h.finish();await Promise.all(jobs);h.pool.close();
});
test('losing all workers stops allocation until an explicit retry creates a replacement',async()=>{
  const h=controlledPool();
  const pending=h.pool.request('predictStructures',query),rejected=assert.rejects(pending);
  h.workers[0].onerror();await rejected;
  await assert.rejects(h.pool.request('predictStructures',query),/没有可用/);assert.equal(h.attempts(),1);
  h.pool.retryCapacity();assert.equal(h.attempts(),2);
  const next=h.pool.request('predictStructures',query);await h.finish();assert.deepEqual(await next,[]);h.pool.close();
});

test('map pack retry rebuilds an empty pool and propagates replacement failure',async()=>{
  const {pool,workers,answer}=fixture();
  const failed=assert.rejects(pool.request('predictStructures',query));workers[0].onerror();await failed;
  const retry=pool.request('retryPacks',{});
  assert.equal(workers.length,2);answer(workers[1],[]);assert.deepEqual(await retry,[]);
  const next=pool.request('predictStructures',query);answer(workers[1],['recovered']);assert.deepEqual(await next,['recovered']);pool.close();
  const h=controlledPool({failureAt:2});h.workers[0].onerror();
  await assert.rejects(h.pool.request('retryPacks',{}),/无法重建/);assert.equal(h.attempts(),2);h.pool.close();
});

test('production primary waits for pack readiness without the auxiliary startup deadline',()=>{
  const OriginalWorker=globalThis.Worker;
  globalThis.Worker=class {postMessage(){} terminate(){}};
  let pool;
  try {
    pool=new ComputePool();
    assert.equal(pool.clients[0].isReady,false);assert.equal(pool.clients[0].startupTimer,undefined);
    pool.clients[0].receive({type:'ready'});assert.equal(pool.clients[0].isReady,true);
  } finally {pool?.close();globalThis.Worker=OriginalWorker;}
});

test('cold batch redistributes on readiness without waiting for new requests',async()=>{
  const h=controlledPool({primaryTimeoutMs:1000,startupTimeoutMs:1000});h.pool.setParallelism(4);
  const jobs=Array.from({length:8},()=>h.pool.request('predictStructures',query));
  assert.equal(h.workers.length,1);assert.equal(h.workers[0].client.pending.size,0);assert.equal(h.pool.queue.length,8);
  h.workers[0].onmessage({data:{type:'ready'}});
  assert.equal(h.workers.length,2);assert.equal(h.workers[0].client.pending.size,1);
  h.workers[1].onmessage({data:{type:'ready'}});
  assert.equal(h.workers.length,3);assert.equal(h.workers[1].client.pending.size,1);
  h.workers[2].onmessage({data:{type:'ready'}});h.workers[3].onmessage({data:{type:'ready'}});
  assert.ok(h.workers.every(w=>w.client.pending.size===1));assert.equal(h.pool.queue.length,4);
  await h.finish();await Promise.all(jobs);h.pool.close();
});

test('warm primary consumes remaining short work while an auxiliary is still starting',async()=>{
  const h=controlledPool({startupTimeoutMs:1000});h.pool.setParallelism(2);
  const jobs=[h.pool.request('predictStructures',query),h.pool.request('predictStructures',query)];
  const primary=h.workers[0],first=primary.messages.find(m=>m.id);
  primary.onmessage({data:{...first,result:['first']}});await new Promise(setImmediate);
  assert.equal(h.workers[1].client.isReady,false);assert.equal(h.workers[1].client.pending.size,0);
  const second=primary.messages.findLast(m=>m.id);assert.notEqual(second.id,first.id);
  primary.onmessage({data:{...second,result:['second']}});
  assert.deepEqual(await Promise.all(jobs),[['first'],['second']]);h.pool.close();
});

test('central queue preserves priority and cancellation without resetting worker caches',async()=>{
  const {pool,workers,answer}=fixture(),w=workers[0];
  const active=pool.request('predictStructures',query),low=pool.request('predictStructures',{...query,seed:'2'},{priority:2});
  const controller=new AbortController();
  const cancelled=assert.rejects(pool.request('predictStructures',{...query,seed:'3'},{priority:0,signal:controller.signal}),/CANCELLED/);
  const high=pool.request('predictStructures',{...query,seed:'4'},{priority:0});controller.abort();
  answer(w,[]);await active;await new Promise(setImmediate);
  assert.equal(w.messages.findLast(m=>m.id).query.seed,'4');answer(w,[]);await high;await new Promise(setImmediate);
  assert.equal(w.messages.findLast(m=>m.id).query.seed,'2');answer(w,[]);await low;await cancelled;
  assert.equal(w.messages.filter(m=>m.action==='reset'||m.action==='cancel').length,0);pool.close();
});

test('spawn navigation precedes queued map tiles without interrupting the active replay or resetting caches',async()=>{
  for(const allocation of [0,100]){
    const {pool,workers,answer}=fixture(),w=workers[0];pool.setAllocation(allocation);
    const active=pool.request('sampleBiomes',query,{priority:0}),tile=pool.request('sampleBiomes',query,{priority:0,workClass:'refine'});
    const spawn=pool.request('predictSpawn',{dimension:'overworld',seed:'-47'},{priority:1});
    assert.equal(w.messages.filter(m=>m.id).length,1);
    answer(w,null);await active;await new Promise(setImmediate);
    assert.equal(w.messages.findLast(m=>m.id).action,'predictSpawn');answer(w,{x:145,z:63});await spawn;await new Promise(setImmediate);
    assert.equal(w.messages.findLast(m=>m.id).action,'sampleBiomes');answer(w,null);await tile;
    assert.ok(!w.messages.some(m=>['cancel','reset'].includes(m.action)));pool.close();
  }
});

test('reset and close discard unassigned jobs as well as in-flight work',async()=>{
  for(const action of ['reset','close']) {
    const {pool,workers}=fixture();
    const results=Array.from({length:5},()=>assert.rejects(pool.request('predictStructures',query),/CANCELLED/));
    pool[action]();await Promise.all(results);
    assert.equal(pool.queue.length,0);assert.equal(pool.jobs.size,0);assert.equal(workers[0].messages.filter(m=>m.id).length,1);pool.close();
  }
});

test('observed cheap work reuses warm engines, while expensive backlogs can still expand',async()=>{
  let clock=0;
  const h=controlledPool({primaryTimeoutMs:1000,startupTimeoutMs:1000,now:()=>clock});
  clock=100;h.workers[0].onmessage({data:{type:'ready'}});
  const complete=async elapsed=>{
    clock+=elapsed;const w=h.workers[0],m=w.messages.findLast(m=>m.id);
    w.onmessage({data:{...m,result:[]}});await new Promise(setImmediate);
  };
  const warm=h.pool.request('predictStructures',query);await complete(1);await warm;
  h.pool.setParallelism(8);
  const cheap=Array.from({length:8},()=>h.pool.request('predictStructures',query));
  assert.equal(h.workers.length,1,'known tiny jobs cannot repay a 100ms engine startup');
  for(let i=0;i<8;i++)await complete(1);await Promise.all(cheap);
  const expensive=h.pool.request('predictStructures',query);await complete(1000);await expensive;
  const backlog=Array.from({length:8},()=>h.pool.request('predictStructures',query));
  assert.equal(h.workers.length,2,'expensive backlog still starts one auxiliary');
  await h.finish();await Promise.all(backlog);h.pool.close();
});
