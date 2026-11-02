// Paired trials of the shipped CPU path. Includes the reported slow seed and
// ordinary controls. No GPU/browser/whole-screen timing claims.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import * as after from '../dist/packs/rwg2/selection.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';
const before=await import(pathToFileURL(path.resolve(process.argv[2])));
const hash=data=>createHash('sha256').update(data).digest('hex');
const keys=Object.fromEntries(Array.from({length:512},(_,i)=>[i,String(i)]));
const make=engine=>createRwgProvider(engine,{noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},keys,{registry:{get:key=>key===undefined?null:{index:Number(key)}},compactSampling:true,yieldTask:async()=>{}});
const slow='-863592958400900545',cases=[
  [slow,-12288,0,128,32],[slow,0,0,128,32],[slow,4096,-4096,128,32],
  [slow,-512,1024,64,4],[slow,-512,1024,64,8],[slow,-512,1024,64,16],
  ['0',0,0,128,32],['-47',-12288,0,128,32],['9007199254740993',4096,-4096,128,32],
];
for(const e of [before,after])await make(e).sampleBiomes({seed:'0',dimension:'overworld',x:0,z:0,width:32,height:32,step:32});
const rows=[];
for(const [seed,x,z,size,step] of cases){
  const query={seed,dimension:'overworld',x,z,width:size,height:size,step},trials=[];
  for(let trial=0;trial<3;trial++){
    const values={};
    for(const key of trial%2?['after','before']:['before','after']){
      const provider=make({before,after}[key]),start=performance.now(),data=await provider.sampleBiomes(query);
      values[key]={ms:performance.now()-start,data};
    }
    assert.deepEqual(values.before.data,values.after.data);
    trials.push({beforeMs:values.before.ms,afterMs:values.after.ms,sha256:hash(values.after.data)});
  }
  const median=k=>trials.map(t=>t[k]).sort((a,b)=>a-b)[1],beforeMs=median('beforeMs'),afterMs=median('afterMs');
  rows.push({query,beforeMs,afterMs,speedup:beforeMs/afterMs,trials});console.log(JSON.stringify(rows.at(-1)));
}
const report={scope:'Isolated single-thread Node providers with production compact sampling; equal final pixels, three alternating trials per query, cold seed/provider caches. Excludes GPU, worker dispatch, rendering and structures.',rows,
  hashes:{before:hash(await readFile(process.argv[2])),after:hash(await readFile(new URL('../dist/packs/rwg2/selection.js',import.meta.url)))}};
await writeFile(new URL('../docs/rwg2-alpha-port-performance-2026-11-01.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
