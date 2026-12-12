import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {ComputePool} from '../dist/engine/compute-pool.js';
import {BiomeRegistry} from '../dist/engine/biome-registry.js';
import {loadProvider,prepareProviders,readRegistry,retryProviders,validateRegistry,workerDirectory} from '../dist/engine/packs.js';

const registryUrl=new URL('../dist/packs/registry.json',import.meta.url);
const raw=JSON.parse(await readFile(registryUrl,'utf8'));

test('compact deployment palettes preserve sampling indices and terrain names, including across packs',async()=>{
  const descriptors=validateRegistry(raw), compact=workerDirectory(descriptors);
  assert.equal(workerDirectory(descriptors),compact);
  assert.ok(compact.biomeTables[0].length>0);
  assert.ok(!('biomes' in compact.packs[0]));
  assert.deepEqual(Object.keys(compact.packs[0].dimensions[0]).sort(),['capabilities','key']);
  const full=new BiomeRegistry(), slim=new BiomeRegistry();
  await prepareProviders({descriptors,registry:full});
  const installed=await prepareProviders({descriptors:validateRegistry({schemaVersion:1,packs:compact.packs}),biomeTables:compact.biomeTables,registry:slim});
  assert.ok(installed.every(p=>!p.error));
  assert.deepEqual(slim.indices, full.indices.map(({key,en,index})=>({key,en,index})));
  const mixed=workerDirectory([descriptors[0],{...descriptors[1],workerBiomeFields:undefined}]);
  assert.equal(mixed.biomeTables,undefined);
  const legacy=new BiomeRegistry();
  await prepareProviders({descriptors:mixed.packs,registry:legacy});
  assert.deepEqual(legacy.indices,full.indices);
  assert.deepEqual(legacy.legacy,full.legacy);
});

test('an invalid pack keeps its local error and releases all tentative indices and aliases',async()=>{
  const pack=raw.packs[0], entry=pack.biomes[0], good={...pack,id:'good',biomes:[entry]};
  const bad={...pack,id:'bad',biomes:[entry,{...entry,key:'test:other'}]};
  const descriptors=validateRegistry({schemaVersion:1,packs:[bad,good]});
  const directory=workerDirectory(descriptors);
  assert.equal(directory.biomeTables,undefined);
  const registry=new BiomeRegistry(), installed=await prepareProviders({descriptors:directory.packs,registry});
  assert.match(installed[0].error.message,/映射冲突/);
  assert.equal(installed[1].error,undefined);
  assert.equal(registry.indices.length,1);
  const a=entry.legacy[0];
  assert.equal(registry.resolveLegacy(a.environment,a.dimension,a.id),entry.key);
  assert.equal(registry.get(entry.key).index,0);
});

test('the primary and newly added workers share the page registry request',async t=>{
  const requests=[],roles=[];
  t.mock.method(globalThis,'fetch',async url=>{
    requests.push(new URL(url).pathname);
    return new Response(await readFile(url));
  });
  const originalWorker=globalThis.Worker;
  t.after(()=>{globalThis.Worker=originalWorker;});
  globalThis.Worker=class {
    constructor(entry,options){
      roles.push(entry.searchParams.get('role'));
      this.worker=new Worker(new URL('./helpers/compute-worker.mjs',import.meta.url),{
        workerData:{entry:entry.href,name:options.name,traceFetch:true}
      });
      this.worker.on('message',data=>{
        if(data.fetch)requests.push(data.fetch);
        else this.onmessage({data});
      });
      this.worker.on('error',()=>this.onerror());
    }
    postMessage(data){this.worker.postMessage(data);}
    terminate(){this.worker.terminate();}
  };
  const registry=readRegistry();
  const pool=new ComputePool(undefined,{getRegistry:()=>registry});
  t.after(()=>pool.close());
  assert.deepEqual(await pool.request('retryPacks',{}),[]);
  const extra=pool.addClient();
  assert.deepEqual(await extra.request('retryPacks',{}),[]);
  assert.deepEqual(requests,[registryUrl.pathname]);
  assert.deepEqual(roles,[null,'auxiliary']);
});

test('selected RWG2 code and profile start together, with no speculative pack downloads',async t=>{
  const pending=Promise.withResolvers(),requests=[];
  t.mock.method(globalThis,'fetch',async url=>{
    requests.push(new URL(url).pathname.split('/').pop());
    return new Response(await readFile(url));
  });
  const installed=await prepareProviders({
    registry:new BiomeRegistry(), descriptors:validateRegistry(raw,registryUrl),
    importer:async url=>{
      requests.push(new URL(url).pathname.split('/').pop());
      await pending.promise;
      return import(url);
    }
  });
  assert.equal(await loadProvider(installed,'end','sampleBiomes',{}),undefined);
  assert.deepEqual(requests,[]);
  const provider=loadProvider(installed,'overworld','sampleBiomes',{overworldGenerator:'rwg2-smooth'});
  try {
    assert.ok(requests.includes('selection.js'));
    assert.ok(requests.includes('profile.json'));
    assert.equal(requests.length,3);
  } finally {pending.resolve();await provider;}
  assert.equal(requests.length,3);
});

test('all optional pack inputs stay inside the installed packs directory',()=>{
  const pack=raw.packs[0];
  for(const [name,value] of [['factory','https://elsewhere.test/factory.js'],['engine','../other.js'],['profile','./profile.js']]){
    const registry={...raw,packs:[{...pack,parallelInputs:{...pack.parallelInputs,[name]:value}}]};
    assert.throws(()=>validateRegistry(registry,registryUrl));
  }
});

test('the registered Overworld engine supplies heights and an isolated, retryable ore replay',async t=>{
  const stock=raw.packs.find(pack=>pack.id==='rwg2-smooth-2.0.9');
  const inputs={...stock.parallelInputs,engine:'./ore-terrain-engine.js'};
  const base=new URL('./fixtures/registry.json',import.meta.url);
  const descriptors=validateRegistry({...raw,packs:[{...stock,parallelInputs:inputs}]},base);
  t.mock.method(globalThis,'fetch',async()=>new Response(await readFile(new URL(stock.parallelInputs.profile,registryUrl))));
  const installed=await prepareProviders({registry:new BiomeRegistry(),descriptors,
    importer:url=>import(url===descriptors[0].parallelInputs.factory ? new URL(stock.parallelInputs.factory,registryUrl) : url)});
  const terrain=await loadProvider(installed,'overworld','sampleBiomes',{overworldGenerator:'rwg2-smooth-291'});
  assert.equal(terrain.defaultOreMap,false);
  assert.equal(terrain.oreTerrainSampler({seed:'1'})(0,0),224);
  await assert.rejects(terrain.oreHostProbe({seed:'1'}),/temporarily unavailable/);
  const first=await terrain.oreHostProbe({seed:'1'}), second=await terrain.oreHostProbe({seed:'2'});
  assert.equal(first.rocks(0,0,40,48),9);
  assert.equal(second.rocks(0,0,40,48),0);
  assert.equal(first.rocks(-16,-16,40,48),9);
  assert.equal((await import(descriptors[0].parallelInputs.engine)).configuredSeed,undefined);
});

test('a failed profile can be retried without fetching a different pack',async t=>{
  const requests=[];
  let offline=true;
  t.mock.method(globalThis,'fetch',async url=>{
    requests.push(new URL(url).pathname);
    return offline?new Response(null,{status:503}):new Response(await readFile(url));
  });
  const installed=await prepareProviders({registry:new BiomeRegistry(),descriptors:validateRegistry(raw,registryUrl)});
  const load=()=>loadProvider(installed,'overworld','sampleBiomes',{overworldGenerator:'rwg2-smooth'});
  await assert.rejects(load,/profile/);
  offline=false;
  assert.deepEqual(await retryProviders(installed),[]);
  assert.equal((await load()).apiVersion,1);
  assert.deepEqual(requests,[new URL('./rwg2/profile.json',registryUrl).pathname,new URL('./rwg2/profile.json',registryUrl).pathname]);
});

for(const shared of [false,true])test(`${shared?'page-initialized':'standalone'} worker recovers after a failed registry`,async t=>{
  const requests=[],ready=Promise.withResolvers(),reply=Promise.withResolvers();
  t.mock.method(globalThis,'fetch',async url=>{
    requests.push(new URL(url).pathname);
    return requests.length===1?new Response(null,{status:503}):Response.json({schemaVersion:1,packs:[]});
  });
  const originalSelf=globalThis.self;
  t.after(()=>{globalThis.self=originalSelf;});
  globalThis.self={name:shared?'page-registry':'',postMessage(data){
    if(data.type==='ready')ready.resolve();
    else if(data.id===1)reply.resolve(data);
  }};
  await import('../dist/engine/worker.js?recovery='+shared);
  if(shared)self.onmessage({data:{action:'initPacks',error:'offline'}});
  await ready.promise;
  self.onmessage({data:{id:1,action:'retryPacks',query:shared?{descriptors:[]}:{} }});
  assert.deepEqual((await reply.promise).result,[]);
  assert.equal(requests.length,shared?0:2);
});

for (const action of ['predictStructures','retryPacks']) test(`retired ${action} does not send a late reply from the worker`,async t=>{
  const started = Promise.withResolvers(), response = Promise.withResolvers();
  const ready = Promise.withResolvers(), nextReply = Promise.withResolvers(), replies = [];
  let fetches = 0;
  t.mock.method(globalThis,'fetch',async()=>{
    if (++fetches === 1) return action === 'retryPacks' ? new Response(null,{status:503}) : Response.json(raw);
    started.resolve();
    return response.promise;
  });
  const originalSelf = globalThis.self;
  t.after(()=>{globalThis.self = originalSelf;});
  globalThis.self = {postMessage(message) {
    if (message.type === 'ready') ready.resolve();
    if (message.id !== undefined) replies.push(message);
    if (message.id === 2) nextReply.resolve(message);
  }};
  await import('../dist/engine/worker.js?late='+action);
  const send = data => self.onmessage({data});
  await ready.promise;
  send({id:1,epoch:0,action,query:{dimension:'overworld',config:{overworldGenerator:'rwg2-smooth'}}});
  await started.promise;
  const reset = action === 'retryPacks';
  send(reset ? {action:'reset',epoch:1} : {action:'cancel',epoch:0,id:1});
  const epoch = reset ? 1 : 0;
  send({id:2,epoch,action:'sampleBiomes',query:{dimension:'end',seed:'0',x:0,z:0,width:1,height:1,step:1}});
  response.resolve(reset ? Response.json({schemaVersion:1,packs:[]}) : new Response(null,{status:503}));
  const sample = await nextReply.promise;
  assert.equal(sample.epoch,epoch);
  assert.ok(sample.result instanceof Uint16Array);
  assert.deepEqual(replies.map(message=>message.id),[2]);
});
