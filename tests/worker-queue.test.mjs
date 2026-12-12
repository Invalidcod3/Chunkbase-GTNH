import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {WorkerClient} from '../dist/engine/worker-client.js';
import {createWorkerQueue} from '../dist/engine/worker-queue.js';

test('world cleanup survives a layer reset, waits for cancellation and precedes new work',async()=>{
  const events=[],oldFinished=Promise.withResolvers(),releaseStarted=Promise.withResolvers(),releaseFinished=Promise.withResolvers();
  const schedule=createWorkerQueue(async ({query},signal)=>{
    events.push(query.label);
    if(query.label==='old'){
      await oldFinished.promise;
      assert.ok(signal.aborted);
      events.push('finished old');
    }
    return null;
  },(job,payload)=>worker.onmessage({data:{id:job.id,epoch:job.epoch,...payload}}),async()=>{
    events.push('release');
    releaseStarted.resolve();
    await releaseFinished.promise;
  });
  const worker={postMessage:schedule,terminate(){}},client=new WorkerClient(()=>worker);
  const old=assert.rejects(client.request('sampleBiomes',{label:'old'}),/CANCELLED/);
  client.reset({releaseTerrain:true});
  client.reset({releaseTerrain:true});
  client.reset();
  const next=client.request('sampleBiomes',{label:'new'});
  assert.deepEqual(events,['old']);
  oldFinished.resolve();
  await releaseStarted.promise;
  assert.deepEqual(events,['old','finished old','release']);
  releaseFinished.resolve();
  await Promise.all([old,next]);
  assert.deepEqual(events,['old','finished old','release','new']);
});

test('an idle worker releases terrain without waiting for the next request',async()=>{
  let releases=0;
  const schedule=createWorkerQueue(()=>assert.fail(),()=>assert.fail(),()=>{releases++;});
  schedule({action:'reset',epoch:1});
  assert.equal(releases,0);
  schedule({action:'reset',epoch:2,releaseTerrain:true});
  assert.equal(releases,1);
});

test('obsolete running and queued scans cancel independently; visible tiles precede exports without concurrent engines',async()=>{
  const started = [], replies = [];
  let active = 0, maxActive = 0;
  const schedule = createWorkerQueue(async ({query},signal) => {
    active++;
    maxActive = Math.max(active,maxActive);
    started.push(query.label);
    try {
      if (query.label === 'old') await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}));
      return null;
    } finally { active--; }
  }, ({id,epoch},payload) => {
    replies.push(id);
    worker.onmessage({data:{id,epoch,...payload}});
  });
  const worker = {postMessage:schedule, terminate(){}};
  const client = new WorkerClient(()=>worker);
  const marker = new AbortController();
  const first = client.request('predictStructures',{label:'old'},{signal:marker.signal,priority:1});
  const queued = client.request('predictStructures',{label:'obsolete-queued'},{signal:marker.signal,priority:1});
  const cancelled = Promise.all([first,queued].map(promise=>assert.rejects(promise,/CANCELLED/)));
  const exported = client.request('predictStructures',{label:'export'});
  const tile = client.request('sampleBiomes',{label:'visible'},{priority:0});
  marker.abort();
  await Promise.all([cancelled,exported,tile]);
  assert.deepEqual(started,['old','visible','export']);
  assert.deepEqual(replies,[4,3]);
  assert.equal(maxActive,1);
  assert.equal(client.pending.size,0);
  await assert.rejects(client.request('predictStructures',{}, {signal:marker.signal}),/CANCELLED/);
});

test('the real worker serves controls while busy and schedules only current-world tiles in stable priority order',{timeout:15000},async t=>{
  // Hold initialization until all requests have reached the worker.
  const worker = new Worker(new URL('./helpers/compute-worker.mjs',import.meta.url),{workerData:{name:'page-registry'}});
  t.after(()=>worker.terminate());
  const controls = [], tiles = [], palettes = [];
  const finished = Promise.withResolvers();
  worker.on('error',finished.reject);
  worker.on('message',message=>{
    if (message.type === 'gpuCompute') {
      controls.push([message.revision,message.state]);
      if (message.revision === 2) worker.postMessage({action:'initPacks',descriptors:[]});
    } else if (message.type === 'biomePalette') palettes.push(message);
    else if (message.id !== undefined) {
      tiles.push(message);
      if (message.id === 7) finished.resolve();
    }
  });
  const tile = (id,epoch,priority) => worker.postMessage({id,epoch,priority,action:'sampleBiomes',paletteProtocol:1,
    query:{dimension:'end',seed:'0',x:0,z:0,width:1,height:1,step:1}});
  tile(1,0,0);
  tile(2,0,0);
  worker.postMessage({action:'reset',epoch:1});
  tile(3,0,0);
  tile(3,1,2);
  tile(4,1,0);
  tile(5,1,0);
  tile(6,1,1);
  tile(7,1,99);
  worker.postMessage({action:'cancel',epoch:0,id:4});
  worker.postMessage({action:'gpuCompute',revision:1,level:3});
  worker.postMessage({action:'gpuCompute',revision:2,level:0});
  await finished.promise;
  assert.deepEqual(controls,[[1,'idle'],[2,'off']]);
  assert.deepEqual(tiles.map(m=>[m.id,m.epoch]),[[4,1],[5,1],[6,1],[3,1],[7,1]]);
  assert.equal(palettes.length,1);
  assert.ok(tiles.every(m=>m.result instanceof Uint16Array && m.result.length === 1 && m.paletteVersion === palettes[0].version));
});
