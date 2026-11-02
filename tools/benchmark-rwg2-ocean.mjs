// Incremental ocean-summary benchmark against the first sparse-sampling build.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import * as after from '../dist/packs/rwg2/selection.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';
if(!process.argv[2])throw Error('Provide the pre-ocean-summary sparse engine');
const before=await import(pathToFileURL(path.resolve(process.argv[2])));
const keys=Object.fromEntries(Array.from({length:512},(_,i)=>[i,String(i)]));
const make=engine=>createRwgProvider(engine,{noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},keys,{registry:{get:key=>({index:Number(key)})},yieldTask:async()=>{}});
const points=[];
const oceanIds=new Set([24,307,308,309,310]);
for(const seed of ['0','-47','9007199254740993']){
  before.configure(seed);let point;
  search:for(let x=-8192;x<=8192;x+=1024)for(let z=-8192;z<=8192;z+=1024){
    const sample=[...before.previewSamples(x-384,z-384,7,7,128)];
    if(oceanIds.has(sample[0])&&sample.every(id=>id===sample[0])){point={seed,x:x-256,z:z-256};break search;}
  }
  assert.ok(point,'uniform ocean benchmark patch');points.push(point);
}
// Warm both compiled implementations equally before timing fresh caches.
for(const engine of [before,after])for(const p of points)
  await make(engine).sampleBiomes({...p,dimension:'overworld',step:8,width:64,height:64});
const rows=[];
for(const [step,width] of [[4,128],[8,64],[16,32],[64,32]]){
  const trials=[];
  for(let trial=0;trial<points.length;trial++){
    const q={...points[trial],dimension:'overworld',step,width,height:width};
    const providers={before:make(before),after:make(after)},values={};
    for(const key of trial%2?['after','before']:['before','after']){
      const start=performance.now(),data=await providers[key].sampleBiomes(q);
      values[key]={data,ms:performance.now()-start};
    }
    assert.deepEqual(values.after.data,values.before.data);
    trials.push({...points[trial],beforeMs:values.before.ms,afterMs:values.after.ms,
      oceanFraction:[...values.after.data].filter(id=>oceanIds.has(id)).length/(width*width)});
  }
  const median=k=>trials.map(t=>t[k]).sort((a,b)=>a-b)[1],round=n=>Math.round(n*100)/100;
  const row={step,width,beforeMs:round(median('beforeMs')),afterMs:round(median('afterMs')),speedup:round(median('beforeMs')/median('afterMs')),trials};
  rows.push(row);console.log(JSON.stringify(row));
}
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={scope:'Node final ocean rasters; median of three seeds; exact pixels; equal engine warmup, fresh seed/provider caches per timed request. Before already includes sparse map sampling. Step 64 covers surrounding coasts as well as ocean.',rows,
  hashes:{before:hash(await readFile(process.argv[2])),after:hash(await readFile(new URL('../dist/packs/rwg2/selection.js',import.meta.url)))}};
await writeFile(new URL('../.test-work/rwg2-performance/ocean-benchmark.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
