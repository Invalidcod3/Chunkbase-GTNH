import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {ComputePool} from '../dist/engine/compute-pool.js';
import {WorkerClient} from '../dist/engine/worker-client.js';
import {biomeRegistry,registerDimension} from '../dist/engine/catalog.js';
import {registerPackBiomes,validateRegistry} from '../dist/engine/packs.js';
const root=new URL('../private-packs/rwg-local-preview/',import.meta.url);
const json=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const manifest=await json('packs/registry.json'),config=await json('environment.json');
const descriptors=validateRegistry(manifest,new URL('packs/registry.json',root));
for(const pack of manifest.packs){registerPackBiomes(pack);for(const d of pack.dimensions)registerDimension(d);}
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))});
const threads=[];
const resourceWorkers=new Set();
const jsonBytes=value=>Buffer.byteLength(JSON.stringify(value));
let compactDirectoryBytes, oreReply;
const parallelism=process.argv.includes('--eight')?8:4;
const allocation=Number(process.argv.find(arg=>arg.startsWith('--allocation='))?.split('=')[1]||0);
assert.ok(Number.isInteger(allocation)&&allocation>=0&&allocation<=100);
const pool=new ComputePool(()=>{
  const client=new WorkerClient(({name})=>{
    const thread=new Worker(new URL('../tests/helpers/compute-worker.mjs',import.meta.url),{workerData:{entry:new URL('engine/worker.js',root).href,name}});
    threads.push(thread);
    const adapter={postMessage(message){
      if(message.workerDirectory)compactDirectoryBytes=jsonBytes(message.workerDirectory);
      if(message.action==='predictResources')resourceWorkers.add(thread);
      thread.postMessage(message);
    },terminate:()=>thread.terminate()};
    thread.on('message',data=>{
      if(data.oreDisplays && !oreReply)oreReply={bytes:jsonBytes({result:data.result,oreDisplays:data.oreDisplays}),displays:data.oreDisplays.length};
      adapter.onmessage({data});
    });
    thread.on('error',()=>adapter.onerror());
    return adapter;
  },{getRegistry:()=>descriptors});
  return client;
},{getHints:()=>({hardwareConcurrency:65,deviceMemory:8})});
try {
  const {loadProviders,findProvider}=await import(new URL('engine/packs.js',root));
  const {biomeRegistry:referenceRegistry}=await import(new URL('engine/catalog.js',root));
  const installed=await loadProviders();assert.ok(installed.every(p=>!p.error));
  pool.setParallelism(parallelism);
  pool.setAllocation(allocation);
  const queries=['twilight','overworld','pluto','ross128b','nether','deep_dark','twilight','overworld'].map((dimension,i)=>({
    dimension,seed:i%2?'9223372036854775807':'-17',x:-517+i*256,z:219-i*128,width:19,height:17,step:i%2?1:16,config,
  }));
  const values=await Promise.all(queries.map((q,i)=>pool.request('sampleBiomes',q,{workClass:i%2?'refine':'coverage'})));
  assert.equal(threads.length,parallelism);
  let pixels=0;
  for(let i=0;i<queries.length;i++) {
    const expected=await findProvider(installed,queries[i].dimension,'sampleBiomes',queries[i].config).sampleBiomes(queries[i]);
    assert.deepEqual([...values[i]].map(id=>biomeRegistry.at(id).key),[...expected].map(id=>referenceRegistry.at(id).key));pixels+=expected.length;
  }
  const q={dimension:'overworld',seed:'-4172144997902289642',mode:'ORES',bounds:{minX:0,minZ:0,maxX:1024,maxZ:1024},config:{...config,oreTerrainCheck:false}};
  const resources=findProvider(installed,q.dimension,'predictResources',q.config);
  const expected=await resources.predictResources(q);
  const result=await pool.request('predictResources',{...q,includeTerrainStatus:true});
  assert.deepEqual(result,{items:expected,terrainFallback:undefined});
  assert.ok(oreReply && oreReply.displays<expected.length);
  for(const x of [-1024,512,2048]){
    const next={...q,bounds:{minX:x,minZ:0,maxX:x+256,maxZ:256}};
    assert.deepEqual(await pool.request('predictResources',next),await resources.predictResources(next));
  }
  const verify={...q,config,dimension:'nether',seed:'-768280173594230661',verifyPoint:true,bounds:{minX:12312,minZ:-21240,maxX:12313,maxZ:-21239}};
  const nether=findProvider(installed,'nether','predictResources',config);
  const expectedPoint=await nether.verifyOrePoint(verify,{getBiomeProvider:()=>findProvider(installed,'nether','sampleBiomes',config)});
  assert.ok(expectedPoint?.options?.length);
  assert.deepEqual(await pool.request('predictResources',verify),expectedPoint);
  assert.equal(pool.clients.length,parallelism);
  assert.equal(resourceWorkers.size,1,'sequential resource regions and the point check reuse one warm worker');
  pool.setParallelism(1);pool.reset();
  const again=await pool.request('sampleBiomes',queries[0]);assert.deepEqual(again,values[0]);
  console.log(JSON.stringify({packCount:descriptors.length,paletteSize:referenceRegistry.indices.length,fullDirectoryBytes:jsonBytes(descriptors),
    compactDirectoryBytes,resourceWorkers:resourceWorkers.size,markers:expected.length,displays:oreReply.displays,fullResultBytes:jsonBytes({result}),compactResultBytes:oreReply.bytes,
    netherPoint:expectedPoint.options.map(m=>m?.id??null)}));
  console.log(JSON.stringify({independentWorkers:parallelism,allocation,queries:queries.length+1,pixels:pixels+again.length,dimensions:[...new Set(queries.map(q=>q.dimension))],mismatches:0}));
} finally {pool.close();await Promise.all(threads.map(t=>t.terminate()));globalThis.fetch=originalFetch;}
