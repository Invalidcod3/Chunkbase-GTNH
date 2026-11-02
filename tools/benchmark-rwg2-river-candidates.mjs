import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import * as after from '../dist/packs/rwg2/selection.js';
const before=await import(pathToFileURL(path.resolve(process.argv[2])));
const fixture=JSON.parse(await readFile(new URL('../tests/fixtures/rwg2-structures-reference.json',import.meta.url),'utf8'));
const cases=[{seed:'-863592958400900545',x:0,z:0,size:64},{seed:'-863592958400900545',x:-64,z:-64,size:64}];
for(const seed of ['0','-47','-863592958400900545']){
  const f=fixture.chunks.find(f=>f.seed===seed&&f.landmarks[3]);assert.ok(f);
  cases.push({seed,x:f.chunk[0]-16,z:f.chunk[1]-16,size:32});
}
const scan=(e,q)=>{
  e.configure(q.seed);const start=performance.now(),data=[];
  for(let z=q.z;z<q.z+q.size;z++)for(let x=q.x;x<q.x+q.size;x++)data.push(...e.landmarkChunk(x,z));
  return {ms:performance.now()-start,data};
};
for(const e of [before,after])scan(e,{seed:'0',x:0,z:0,size:8});
const rows=[];
for(const q of cases){
  const trials=[];let data;
  for(let trial=0;trial<3;trial++){
    const values={};for(const k of trial%2?['after','before']:['before','after'])values[k]=scan({before,after}[k],q);
    assert.deepEqual(values.after.data,values.before.data);data=values.after.data;
    trials.push({beforeMs:values.before.ms,afterMs:values.after.ms});
  }
  let noRiver=0,riverOnly=0,junctionCandidates=0,riverLandmarks=0;after.configure(q.seed);
  for(let z=q.z;z<q.z+q.size;z++)for(let x=q.x;x<q.x+q.size;x++){
    const mask=after.riverCandidateMask(x,z);if(mask===0)noRiver++;else if(mask===1)riverOnly++;else junctionCandidates++;
  }
  for(let i=3;i<data.length;i+=6)riverLandmarks+=data[i];
  const median=k=>trials.map(t=>t[k]).sort((a,b)=>a-b)[1],beforeMs=median('beforeMs'),afterMs=median('afterMs');
  rows.push({...q,units:'chunk coordinates',chunks:q.size*q.size,noRiver,riverOnly,junctionCandidates,riverLandmarks,beforeMs,afterMs,speedup:beforeMs/afterMs,trials});
  console.log(JSON.stringify(rows.at(-1)));
}
const hash=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
const report={scope:'Exact lava/river landmark scan, three alternating cold-seed trials per region, native-verified junction centres included. Whole output arrays agree, including absent landmarks. Not full structure or browser wall time.',rows,hashes:{before:await hash(process.argv[2]),after:await hash(new URL('../dist/packs/rwg2/selection.js',import.meta.url))}};
await writeFile(new URL('../docs/rwg2-river-candidates-performance-2026-11-01.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
