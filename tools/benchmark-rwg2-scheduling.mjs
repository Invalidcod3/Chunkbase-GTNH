// Real browser Worker modules in Node worker_threads; no browser/rendering timing.
import {Worker} from 'node:worker_threads';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ComputePool} from '../dist/engine/compute-pool.js';
import {WorkerClient} from '../dist/engine/worker-client.js';
import {collectStructureView} from '../dist/engine/structure-query.js';
import {kinds,markerTypeKey} from '../dist/engine/catalog.js';
const root=new URL('../',import.meta.url);
if(!process.argv[2])throw Error('Supply the pre-change release directory');
const beforeDir=pathToFileURL(path.resolve(process.argv[2])+path.sep);
const beforeCollect=(await import(new URL('engine/structure-query.js',beforeDir))).collectStructureView;
const allExcluded=Object.keys(kinds),threads=[];
async function makePool(entry){
  const ready=[];
  const pool=new ComputePool(()=>{
    const worker=new Worker(new URL('../tests/helpers/compute-worker.mjs',import.meta.url),{workerData:{entry:entry.href}});threads.push(worker);
    const adapter={postMessage:m=>worker.postMessage(m),terminate:()=>worker.terminate()};
    const client=new WorkerClient(()=>adapter,{waitForReady:true});
    ready.push(new Promise((resolve,reject)=>{worker.on('message',data=>{adapter.onmessage({data});if(data.type==='ready')resolve();});worker.on('error',error=>{adapter.onerror();reject(error);});}));
    return client;
  },{getHints:()=>({hardwareConcurrency:8,deviceMemory:8})});
  pool.setParallelism(4);while(pool.clients.length<4)pool.addClient();await Promise.all(ready);return pool;
}
const environment=JSON.parse(await readFile(new URL('environment.json',beforeDir),'utf8'));
const base={seed:'-863592958400900545',dimension:'overworld',config:{...environment,overworldGenerator:'rwg2-smooth'}};
const defaults=['THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR','VANILLA_SPAWNER_DUNGEON','WORLD_SPAWN'];
const cases=[
  {name:'visible structures',x:-512,z:-512,excludedKinds:defaults},
  {name:'river chamber only',x:-12224,z:-10304,excludedKinds:allExcluded.filter(k=>['LOOTGAMES_DUNGEON','RWG2_RIVER_CHAMBER_GAME'].includes(k)===false)},
  {name:'monuments only',x:-12224,z:-10304,excludedKinds:allExcluded.filter(k=>k!=='OCEAN_MONUMENT')},
];
const pools=[];const rows=[];
try{
  // Initialize both modes once. Every measured scan starts with cleared seed caches.
  pools.push(await makePool(new URL('engine/worker.js',beforeDir)));
  pools.push(await makePool(new URL('dist/engine/worker.js',root)));
  for(const c of cases){
    const q={...base,excludedKinds:c.excludedKinds,bounds:{minX:c.x,minZ:c.z,maxX:c.x+1024,maxZ:c.z+1024}};
    const trials=[];
    for(let trial=0;trial<3;trial++){
      const data=[];
      for(const mode of trial%2?[1,0]:[0,1]){
        const pool=pools[mode];
        await Promise.all(pool.clients.map(client=>client.request('predictStructures',{...q,seed:String(trial+31),excludedKinds:allExcluded,bounds:{minX:0,minZ:0,maxX:16,maxZ:16}})));
        let peak=0;
        const request=(action,query,options)=>{
          const result=pool.request(action,query,{...options,viewportStructure:true,priority:1});peak=Math.max(peak,pool.running.size);return result;
        };
        const start=performance.now();
        const result=await (mode?collectStructureView:beforeCollect)(request,q,{batchSize:256,centreFirst:true,concurrency:mode?4:1,
          select:values=>values.filter(m=>!q.excludedKinds.includes(m.kind)&&!q.excludedKinds.includes(markerTypeKey(m)))});
        data[mode]={ms:performance.now()-start,peak,result};
      }
      assert.deepEqual(data[1].result,data[0].result,c.name);
      trials.push({beforeMs:data[0].ms,afterMs:data[1].ms,beforePeak:data[0].peak,afterPeak:data[1].peak,
        markers:data[1].result.items.length,sha256:createHash('sha256').update(JSON.stringify(data[1].result)).digest('hex')});
    }
    const median=key=>trials.map(t=>t[key]).sort((a,b)=>a-b)[1];
    const beforeMs=median('beforeMs'),afterMs=median('afterMs');
    const row={name:c.name,query:q,beforeMs,afterMs,speedup:beforeMs/afterMs,trials};rows.push(row);console.log(JSON.stringify(row));
  }
  const report={scope:'Same 1024x1024 block views, three alternating trials, four initialized real Worker module graphs in both modes; cold seed caches and installed environment config. Before: serial batches and old filtering; after: up to four batches and selective groups. Excludes startup, spawn estimate, GPU, browser rendering and simultaneous biome refinement. Exact visible marker arrays and scan order agree.',beforeDirectory:path.relative(fileURLToPath(root),fileURLToPath(beforeDir)).split(path.sep).join('/'),rows,hashes:{}};
  for(const file of ['dist/packs/rwg2/selection.js','dist/packs/rwg2/provider.js','dist/engine/rwg2-structures.js','dist/engine/compute-pool.js','dist/engine/structure-query.js','dist/engine/query-regions.js','dist/engine/native.js','dist/engine/mod-structures.js','dist/engine/rwg-provider.js','dist/engine/surface-structures.js'])report.hashes[file]=createHash('sha256').update(await readFile(new URL(file,root))).digest('hex');
  await writeFile(new URL('docs/rwg2-scheduling-performance-2026-11-02.json',root),JSON.stringify(report,null,2)+'\n');
}finally{for(const pool of pools)pool.close();await Promise.all(threads.map(worker=>worker.terminate()));}
