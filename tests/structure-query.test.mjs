import test from 'node:test';
import assert from 'node:assert/strict';
import {collectStructureView} from '../dist/engine/structure-query.js';
import {predictStructures} from '../dist/engine/native.js';
import {collectDungeonView,DUNGEON_KIND} from '../dist/engine/dungeon-query.js';
import {collectResourceView} from '../dist/engine/resource-query.js';
import {queryRegions} from '../dist/engine/query-regions.js';
const encode=a=>a.map(m=>`${m.kind}:${m.subtype}:${m.x}:${m.z}`).sort();
test('region iterators reject a stride that cannot advance by a whole block',()=>{
  const bounds={minX:-8,minZ:-8,maxX:8,maxZ:8};
  for (const size of [0,-1,0.5,Infinity,NaN])assert.throws(()=>queryRegions(bounds,size,true),/region size/);
});
test('bounded structure batches match whole queries across negative and unaligned region edges',async()=>{
  for(const dimension of ['overworld','nether','moon','end']) {
    const q={seed:'9007199254740993',dimension,bounds:{minX:-2101,minZ:-1025,maxX:2311,maxZ:1233}};
    const full=predictStructures(q).filter(m=>m.x>=q.bounds.minX&&m.x<q.bounds.maxX&&m.z>=q.bounds.minZ&&m.z<q.bounds.maxZ);
    const result=await collectStructureView(async(action,q)=>predictStructures(q),q);
    assert.deepEqual(encode(result.items),encode(full),dimension);assert.equal(result.truncated,false);
  }
});
test('large structure views respect provider limits; export filtering stops the scan at its limit',async()=>{
  const q={seed:'0',dimension:'moon',bounds:{minX:0,minZ:0,maxX:15360,maxZ:7200}};
  const result=await collectStructureView(async(action,q)=>{
    assert.equal(action,'predictStructures');assert.ok((q.bounds.maxX-q.bounds.minX)*(q.bounds.maxZ-q.bounds.minZ)<=1048576);
    return predictStructures(q);
  },q,{centreFirst:true});
  assert.ok(result.items.length>0);assert.equal(result.truncated,false);
  let calls=0;
  const limited=await collectStructureView(async(action,q)=>{calls++;return [{kind:'DROP',x:1,z:1},{kind:'KEEP',x:2,z:2},{kind:'KEEP',x:2,z:2},{kind:'KEEP',subtype:'other',x:2,z:2}];},q,{limit:2,select:a=>a.filter(m=>m.kind==='KEEP')});
  assert.equal(calls,1);assert.equal(limited.items.length,2);assert.equal(limited.truncated,true);
});
test('cancelled structure batches publish nothing late and launch no further regions',async()=>{
  let cancelled=false,calls=0;
  await assert.rejects(collectStructureView(async()=>{calls++;cancelled=true;return [];},{bounds:{minX:0,minZ:0,maxX:4096,maxZ:4096}},{isCancelled:()=>cancelled,onBatch:()=>assert.fail('late batch')}),/CANCELLED/);
  assert.equal(calls,1);
});

test('crossing the old sort limit keeps the centre first in every viewport and leaves exports row-major',async()=>{
  const b={minX:-16400,maxX:16400,minZ:-16384,maxZ:16384};
  const q={bounds:b}, first=[];
  const call=async(action,{bounds,structureGroup})=>{
    first.push(bounds);
    return [{kind:structureGroup==='dungeons'?DUNGEON_KIND:'VILLAGE',x:bounds.minX,z:bounds.minZ}];
  };
  for(const count of [16384,16640]) {
    const bounds=count===16384?{...b,minX:-16384,maxX:16384}:b;
    const result=await collectStructureView(call,{bounds},{limit:1,centreFirst:true,batchSize:256,
      onBatch(items,p){assert.equal(p.total,count);assert.deepEqual(p.bounds,first[0]);}});
    assert.equal(result.truncated,true);
    assert.deepEqual(first.shift(),{minX:-256,minZ:-256,maxX:0,maxZ:0});
  }
  await collectDungeonView(call,q,{limit:1});
  assert.deepEqual(first.shift(),{minX:-256,minZ:-256,maxX:0,maxZ:0});
  const large={bounds:{minX:-30000000,minZ:-30000000,maxX:30000000,maxZ:30000000}};
  await collectResourceView(call,large,{limit:1,centreFirst:true});
  assert.deepEqual(first.shift(),{minX:-1024,minZ:-1024,maxX:0,maxZ:0});
  for(const collect of [collectStructureView,collectResourceView]){
    await collect(call,large,{limit:1});
    assert.deepEqual(first.shift(),{minX:-30000000,minZ:-30000000,maxX:-29999104,maxZ:-29999104});
  }
});

test('lazy centre-first regions agree with a stable full sort at clipped edges and distance ties',()=>{
  const ranges=[
    [-30000000,-17,-29996481,388],[-97,-88,3,7],[-1,-1,1,2],[-1548,-3001,950,5188],
    [-16400,-16384,16400,16384],[29999111,29999547,30000000,30000000],
  ];
  for(const size of [256,512,1024])for(const [minX,minZ,maxX,maxZ] of ranges) {
    const b={minX,minZ,maxX,maxZ},expected=[];
    for(let z=Math.floor(minZ/size)*size;z<maxZ;z+=size)
      for(let x=Math.floor(minX/size)*size;x<maxX;x+=size)
        expected.push({minX:Math.max(minX,x),minZ:Math.max(minZ,z),maxX:Math.min(maxX,x+size),maxZ:Math.min(maxZ,z+size)});
    const distance=r=>Math.hypot((r.minX+r.maxX-minX-maxX)/2,(r.minZ+r.maxZ-minZ-maxZ)/2);
    const {count,batches}=queryRegions(b,size,true);
    assert.equal(count,expected.length);
    assert.deepEqual([...batches],expected.sort((a,c)=>distance(a)-distance(c)));
  }
});

test('an interrupted world-wide scan stops after the first published batch and cancels look-ahead',async()=>{
  const controller=new AbortController(), calls=[];
  const bounds={minX:-30000000,minZ:-30000000,maxX:30000000,maxZ:30000000};
  await assert.rejects(collectStructureView(async(_a,q,{signal})=>{
    calls.push({bounds:q.bounds,signal});
    return [];
  },{bounds},{batchSize:256,concurrency:4,centreFirst:true,signal:controller.signal,onBatch(_,p){
    assert.equal(p.scanned,1);
    assert.deepEqual(p.bounds,{minX:-256,minZ:-256,maxX:0,maxZ:0});
    controller.abort();
  }}),/CANCELLED/);
  assert.equal(calls.length,4);
  assert.ok(calls.every(c=>c.signal.aborted));
});
