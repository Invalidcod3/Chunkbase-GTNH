import test from 'node:test';
import assert from 'node:assert/strict';
import {collectStagedStructureView} from '../dist/engine/structure-query.js';

test('seed locations appear first, then full regions replace them without spending the final marker limit',async()=>{
  const events=[],frames=[];let released=0;
  const q={bounds:{minX:0,minZ:0,maxX:2048,maxZ:1024}};
  const result=await collectStagedStructureView(async(action,p)=>{
    events.push(p.structureGroup||'full');
    if(p.structureGroup==='seed')return [{kind:'MINESHAFT',x:p.bounds.minX+1,z:1},{kind:'MINESHAFT',x:p.bounds.minX+2,z:1}];
    assert.equal(released,1);return [{kind:'VILLAGE',x:p.bounds.minX+4,z:4}];
  },q,{limit:2,batchSize:1024,onQuickComplete:()=>released++,onBatch:(items,p)=>frames.push({items,phase:p.phase})});
  assert.deepEqual(events,['seed','full','full']);assert.equal(frames[0].phase,'seed');
  assert.deepEqual(result.items.map(m=>m.kind),['VILLAGE','VILLAGE']);assert.equal(result.truncated,false);
});

test('quick scan errors always release the refinement hold',async()=>{
  let released=0;
  await assert.rejects(collectStagedStructureView(async()=>{throw Error('failure');},{bounds:{minX:0,minZ:0,maxX:1,maxZ:1}},{onQuickComplete:()=>released++}),/failure/);
  assert.equal(released,1);
});

test('a failed optional centre preview still allows the regular near-view scan',async()=>{
  const calls=[],marker={kind:'VILLAGE',x:8,z:8};
  const result=await collectStagedStructureView(async(_action,q)=>{
    calls.push(q.structureGroup??'full');
    if(q.structureGroup==='seed')throw Error('preview unavailable');
    return [marker];
  },{bounds:{minX:0,minZ:0,maxX:128,maxZ:128}},{firstRegionOnly:true});
  assert.deepEqual(calls,['seed','full']);
  assert.deepEqual(result,{items:[marker],truncated:false});
});

test('an unpublished full batch still retires its previews without mutating earlier frames',async()=>{
  const bounds={minX:-513,minZ:-1,maxX:268,maxZ:1};
  const seed=[-513,-512,-257,-256,-1,0,255,256,267].map(x=>({x,z:0,kind:'MINESHAFT'}));
  const inside=(p,b)=>p.x>=b.minX && p.x<b.maxX && p.z>=b.minZ && p.z<b.maxZ;
  const covered=[],frames=[],final=[];
  await collectStagedStructureView(async(_,q)=>{
    if(q.structureGroup==='seed')return seed.filter(m=>inside(m,q.bounds));
    covered.push(q.bounds);
    return [{x:q.bounds.minX,z:q.bounds.minZ,kind:'VILLAGE'}];
  },{bounds},{concurrency:4,centreFirst:true,
    shouldPublish:p=>p.scanned===1 || p.scanned===p.total || p.scanned===7,
    onBatch(items,p){
      if(p.phase==='seed'){if(p.scanned===p.total)final.push(...items);return;}
      const processed=covered.slice(0,p.scanned);
      const expected=processed.map(b=>({x:b.minX,z:b.minZ,kind:'VILLAGE'}))
        .concat(final.filter(m=>!processed.some(b=>inside(m,b))));
      assert.deepEqual(p.bounds,processed.at(-1));
      frames.push({items,expected});
    }});
  assert.equal(frames.length,3);
  for(const f of frames)assert.deepEqual(f.items,f.expected);
});
