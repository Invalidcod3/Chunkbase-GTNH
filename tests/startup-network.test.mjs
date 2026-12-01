import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {ComputePool} from '../dist/engine/compute-pool.js';
import {BiomeRegistry} from '../dist/engine/biome-registry.js';
import {loadProvider,prepareProviders,readRegistry,retryProviders,validateRegistry} from '../dist/engine/packs.js';

const registryUrl=new URL('../dist/packs/registry.json',import.meta.url);
const raw=JSON.parse(await readFile(registryUrl,'utf8'));

test('the primary and newly added workers share the page registry request',async t=>{
  const requests=[];
  t.mock.method(globalThis,'fetch',async url=>{
    requests.push(new URL(url).pathname);
    return new Response(await readFile(url));
  });
  const originalWorker=globalThis.Worker;
  t.after(()=>{globalThis.Worker=originalWorker;});
  globalThis.Worker=class {
    constructor(entry,options){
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
