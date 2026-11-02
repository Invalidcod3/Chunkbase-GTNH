// Paired Node compute benchmark and exact-output audit, not browser latency.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import * as after from '../dist/packs/rwg2/selection.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';

if(!process.argv[2])throw Error('Provide the preserved pre-optimization engine');
const before=await import(pathToFileURL(path.resolve(process.argv[2])));
const registry={get:key=>key===undefined?null:{index:Number(key)}};
const keys=Object.fromEntries(Array.from({length:512},(_,i)=>[i,String(i)]));
const make=engine=>createRwgProvider(engine,{noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},keys,{registry,yieldTask:async()=>{}});
const measure=async fn=>{const t=performance.now(),data=await fn();return {ms:performance.now()-t,data};};
const hash=data=>createHash('sha256').update(data).digest('hex');
// Audit distributed chunks, outside the original fixture locations. Different
// dimensions/structure predictions continue to use the full terrain adapter.
let random=0x42367631,checked=0;const ids=new Set();
const next=()=>{random^=random<<13;random^=random>>>17;random^=random<<5;return random>>>0;};
for(const seed of ['0','-47','9007199254740993','-9223372036854775808','-863592958400900545']){
  before.configure(seed);after.configure(seed);
  for(let i=0;i<256;i++){
    const cx=(next()%4000)-2000,cz=(next()%4000)-2000,expected=before.finalChunk(cx,cz);
    // Non-divisor strides fall back to their exact in-chunk grid, and calls may
    // cross chunk boundaries. Sample those before filling the dense cache.
    for(const step of [3,8,17]){
      const x=cx*16+3,z=cz*16+5,raw=after.finalSamples(x,z,7,2,step),cache=new Map();
      for(let row=0;row<2;row++)for(let col=0;col<7;col++){
        const wx=x+col*step,wz=z+row*step,tx=Math.floor(wx/16),tz=Math.floor(wz/16),key=`${tx}:${tz}`;
        if(!cache.has(key))cache.set(key,before.finalChunk(tx,tz));
        assert.equal(raw[row*7+col],cache.get(key)[(wz&15)*16+(wx&15)],`${seed} @ ${wx},${wz} step ${step}`);
      }
    }
    assert.deepEqual([...after.finalChunk(cx,cz)],[...expected],`${seed} @ ${cx},${cz}`);
    expected.forEach(id=>ids.add(id));checked++;
  }
  console.log(JSON.stringify({auditSeed:seed,chunks:checked,biomes:ids.size}));
}
const rows=[];
for(const engine of [before,after])await make(engine).sampleBiomes({seed:'0',dimension:'overworld',x:0,z:0,width:16,height:16,step:4});
for(const step of [4,8,16]){
  const trials=[];
  for(let trial=0;trial<3;trial++){
    const q={seed:['0','-47','9007199254740993'][trial],dimension:'overworld',x:-512,z:1024,width:64,height:64,step};
    const providers={before:make(before),after:make(after)},values={};
    for(const key of trial%2?['after','before']:['before','after'])values[key]=await measure(()=>providers[key].sampleBiomes(q));
    assert.deepEqual(values.after.data,values.before.data);
    const repeat=await measure(()=>providers.after.sampleBiomes(q));assert.deepEqual(repeat.data,values.before.data);
    trials.push({seed:q.seed,beforeMs:values.before.ms,afterMs:values.after.ms,repeatMs:repeat.ms,pixelSha256:hash(values.after.data)});
  }
  const median=k=>trials.map(t=>t[k]).sort((a,b)=>a-b)[1],round=n=>Math.round(n*100)/100;
  const row={step,beforeMs:round(median('beforeMs')),afterMs:round(median('afterMs')),speedup:round(median('beforeMs')/median('afterMs')),trials};
  rows.push(row);console.log(JSON.stringify(row));
}
const report={scope:'Node 64x64 exact final rasters, median of three seeds, alternating version order, fresh provider/seed caches; no browser or whole-game timing claim',audit:{chunks:checked,biomes:[...ids].sort((a,b)=>a-b),mismatches:0},rows,
  hashes:{before:hash(await readFile(process.argv[2])),after:hash(await readFile(new URL('../dist/packs/rwg2/selection.js',import.meta.url)))}};
await writeFile(new URL('../.test-work/rwg2-performance/benchmark.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
