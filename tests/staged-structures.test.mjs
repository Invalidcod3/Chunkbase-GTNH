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
