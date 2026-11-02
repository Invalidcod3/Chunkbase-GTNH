import test from 'node:test';
import assert from 'node:assert/strict';
import {collectStructureView,collectStagedStructureView} from '../dist/engine/structure-query.js';
const query={seed:'0',dimension:'overworld',bounds:{minX:0,minZ:0,maxX:1024,maxZ:256}};
const tick=()=>new Promise(setImmediate);
test('parallel structure batches publish in deterministic region order even when later regions finish first',async()=>{
  const pending=[],frames=[];
  const result=collectStructureView((action,q)=>new Promise(resolve=>pending.push({q,resolve})),query,
    {concurrency:4,batchSize:256,onBatch:(items,p)=>frames.push({xs:items.map(m=>m.x),x:p.bounds.minX})});
  assert.equal(pending.length,4);
  const finish=i=>pending[i].resolve([{kind:'VILLAGE',x:pending[i].q.bounds.minX,z:0}]);
  finish(3);finish(2);finish(1);await tick();assert.equal(frames.length,0);
  finish(0);assert.deepEqual((await result).items.map(m=>m.x),[0,256,512,768]);
  assert.deepEqual(frames.map(f=>f.x),[0,256,512,768]);
});
test('parallel look-ahead cancels surplus work at the same limit as serial scanning',async()=>{
  const pending=[];let aborted=0;
  const result=collectStructureView((action,q,{signal})=>new Promise((resolve,reject)=>{
    pending.push({q,resolve});signal.addEventListener('abort',()=>{aborted++;reject(Error('CANCELLED'));},{once:true});
  }),query,{concurrency:4,batchSize:256,limit:1});
  pending[0].resolve([{kind:'VILLAGE',x:0,z:0}]);const values=await result;
  assert.equal(values.truncated,true);assert.equal(values.items.length,1);assert.equal(pending.length,4);assert.equal(aborted,4);
});
test('parent abort and provider errors cancel parallel requests without publishing late results',async()=>{
  for(const fail of [false,true]){
    const controller=new AbortController();let aborted=0,calls=0,rejectFirst;
    const result=collectStructureView((action,q,{signal})=>new Promise((resolve,reject)=>{
      if(!calls++)rejectFirst=reject;
      signal.addEventListener('abort',()=>{aborted++;reject(Error('CANCELLED'));},{once:true});
    }),query,{concurrency:4,batchSize:256,signal:controller.signal,onBatch:()=>assert.fail('late result')});
    const rejected=assert.rejects(result,fail?/provider failed/:/CANCELLED/);
    if(fail)rejectFirst(Error('provider failed'));else controller.abort();
    await rejected;assert.equal(aborted,4);assert.equal(calls,4);
  }
});
test('staged parallel scans release refinement and replace only the published full regions',async()=>{
  const q={bounds:{minX:0,minZ:0,maxX:1024,maxZ:1024}},frames=[];let released=0;
  const result=await collectStagedStructureView(async(action,p)=>{
    if(p.structureGroup==='seed')return [{kind:'MINESHAFT',x:1,z:1},{kind:'MINESHAFT',x:900,z:900}];
    assert.equal(released,1);await tick();return [{kind:'VILLAGE',x:p.bounds.minX+1,z:p.bounds.minZ+1}];
  },q,{concurrency:4,onQuickComplete:()=>released++,onBatch:(items,p)=>frames.push({items:[...items],phase:p.phase})});
  assert.equal(released,1);assert.equal(result.items.length,16);
  assert.ok(frames[1].items.some(m=>m.kind==='MINESHAFT'&&m.x===900));
  assert.ok(!frames.at(-1).items.some(m=>m.kind==='MINESHAFT'));
});
