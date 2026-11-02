// Compare exact maps around an independently verified river junction and
// manager-selected coastal/interior/ocean patches. No browser timing claims.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import * as after from '../dist/packs/rwg2/selection.js';
const before=await import(pathToFileURL(path.resolve(process.argv[2])));
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const profile=await read('./rwg2-compiler/profile.json'),fixtures=await read('../tests/fixtures/rwg2-structures-reference.json');
const oceans=new Set(profile.biomes.filter(b=>/ocean/i.test(b.name)).map(b=>b.id));
const cases=new Map();after.configure('0');
search:for(let x=-8192;x<=8192;x+=512)for(let z=-8192;z<=8192;z+=512){
  const raw=[...after.previewSamples(x,z,9,9,64)],fraction=raw.filter(id=>oceans.has(id)).length/raw.length;
  const kind=fraction===1?'ocean':fraction===0?'land':fraction>.25&&fraction<.75?'coast':null;
  if(kind&&!cases.has(kind))cases.set(kind,{seed:'0',x,z,previewOceanFraction:fraction});
  if(cases.size===3)break search;
}
const river=fixtures.chunks.find(f=>f.seed==='0'&&f.landmarks[3]);assert.ok(river);
cases.set('river-junction',{seed:river.seed,x:river.landmarks[4]-256,z:river.landmarks[5]-256,junction:river.landmarks.slice(4,6)});
const rows=[];
for(const [kind,p] of cases){
  const trials=[];
  for(let trial=0;trial<3;trial++){
    const values={};
    for(const key of trial%2?['after','before']:['before','after']){
      const engine={before,after}[key];engine.configure(p.seed);
      const started=performance.now(),data=engine.finalSamples(p.x,p.z,32,32,16);
      values[key]={data:[...data],ms:performance.now()-started};
    }
    assert.deepEqual(values.before.data,values.after.data,kind);
    trials.push({beforeMs:values.before.ms,afterMs:values.after.ms});
  }
  const median=k=>trials.map(t=>t[k]).sort((a,b)=>a-b)[1];
  const beforeMs=median('beforeMs'),afterMs=median('afterMs');
  const landmarks=[];
  for(let trial=0;trial<3;trial++){
    const values={};
    for(const key of trial%2?['after','before']:['before','after']){
      const engine={before,after}[key];engine.configure(p.seed);const data=[],start=performance.now();
      for(let cz=Math.floor(p.z/16);cz<Math.floor(p.z/16)+32;cz++)for(let cx=Math.floor(p.x/16);cx<Math.floor(p.x/16)+32;cx++)data.push(...engine.landmarkChunk(cx,cz));
      values[key]={data,ms:performance.now()-start};
    }
    assert.deepEqual(values.before.data,values.after.data,kind+' landmarks');
    landmarks.push({beforeMs:values.before.ms,afterMs:values.after.ms});
  }
  const landmarkMedian=k=>landmarks.map(t=>t[k]).sort((a,b)=>a-b)[1];
  rows.push({kind,...p,width:32,height:32,step:16,beforeMs,afterMs,speedup:beforeMs/afterMs,trials,
    landmarks:{chunks:1024,beforeMs:landmarkMedian('beforeMs'),afterMs:landmarkMedian('afterMs'),trials:landmarks}});
  console.log(JSON.stringify(rows.at(-1)));
}
const hash=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
const report={scope:'Node CPU map engine; equal 512x512 block patches, 1024 final samples at step16; median of 3 cold-seed trials with alternating order. River junction verified by native JVM fixture. Ocean/coast classification uses the preview manager. Not browser loading time.',rows,hashes:{before:await hash(process.argv[2]),after:await hash(new URL('../dist/packs/rwg2/selection.js',import.meta.url))}};
await writeFile(new URL('../docs/rwg2-boundary-performance-2026-11-01.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
