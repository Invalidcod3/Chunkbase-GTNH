import test from 'node:test';
import assert from 'node:assert/strict';
import {collectDungeonView,DUNGEON_KIND} from '../dist/engine/dungeon-query.js';
import {dungeonSourceBounds} from '../dist/engine/query-regions.js';
const query={seed:'0',dimension:'overworld',bounds:{minX:-300,minZ:-300,maxX:700,maxZ:700}};
test('dungeon scans publish small central regions first, cover negative bounds, and discard unrelated records',async()=>{
  const queries=[],progress=[];
  const result=await collectDungeonView(async(action,q)=>{
    assert.equal(action,'predictStructures');queries.push(q);
    const m={kind:DUNGEON_KIND,x:q.bounds.minX,z:q.bounds.minZ,subtype:'20'};
    return [m,{...m},{...m,x:q.bounds.maxX},{...m,kind:'VILLAGE'}];
  },query,{onBatch:(items,p)=>progress.push({...p,length:items.length})});
  assert.deepEqual(queries[0].bounds,{minX:0,minZ:0,maxX:256,maxZ:256});
  assert.ok(queries.every(q=>q.structureGroup==='dungeons'&&q.bounds.maxX-q.bounds.minX<=256&&q.bounds.maxZ-q.bounds.minZ<=256));
  assert.equal(queries.reduce((sum,q)=>sum+(q.bounds.maxX-q.bounds.minX)*(q.bounds.maxZ-q.bounds.minZ),0),1000000);
  assert.equal(result.items.length,25);assert.equal(progress.at(-1).scanned,25);assert.equal(result.truncated,false);
});
test('dungeon cancellation stops before the next region and limits stop scanning',async()=>{
  let cancelled=false,calls=0;
  const request=async(a,q)=>{calls++;return [{kind:DUNGEON_KIND,x:q.bounds.minX,z:q.bounds.minZ}];};
  await assert.rejects(collectDungeonView(request,query,{isCancelled:()=>cancelled,onBatch:()=>cancelled=true}),/CANCELLED/);assert.equal(calls,1);
  calls=0;const result=await collectDungeonView(request,query,{limit:2});assert.equal(calls,2);assert.equal(result.items.length,2);assert.equal(result.truncated,true);
});

test('parallel dungeon replies retain centre order, batch clipping and the original room identity',async()=>{
  const pending=[],progress=[];
  const view={...query,bounds:{minX:-256,minZ:0,maxX:256,maxZ:256}};
  const scan=collectDungeonView((_,q)=>{
    const part=Promise.withResolvers();
    pending.push({...part,x:q.bounds.minX});
    return part.promise;
  },view,{concurrency:2,onBatch:(items,p)=>progress.push({...p,length:items.length})});
  assert.deepEqual(pending.map(p=>p.x),[-264,-8]);
  const room={kind:DUNGEON_KIND,x:-8,y:20,z:8,subtype:'20'};
  const next={...room,x:0};
  pending[1].resolve([next]);
  await new Promise(setImmediate);
  assert.deepEqual(progress,[]);
  pending[0].resolve([room,{...room,y:21},{...next,subtype:'outside'}]);
  assert.deepEqual(await scan,{items:[room,next],truncated:false});
  assert.deepEqual(progress,[
    {scanned:1,total:2,truncated:false,length:1},
    {scanned:2,total:2,truncated:false,length:2},
  ]);
});

test('a dungeon limit or malformed result cancels outstanding work without publishing it',async()=>{
  for(const malformed of [false,true]){
    let calls=0,aborted=false;
    const scan=collectDungeonView((_,q,{signal})=>{
      if(++calls===1)return malformed?null:[{kind:DUNGEON_KIND,x:8,z:8}];
      return new Promise((_,reject)=>signal.addEventListener('abort',()=>{
        aborted=true;reject(Error('CANCELLED'));
      },{once:true}));
    },query,{concurrency:2,limit:1});
    if(malformed)await assert.rejects(scan,/刷怪笼函数返回了无效结果/);
    else assert.deepEqual(await scan,{items:[{kind:DUNGEON_KIND,x:8,z:8}],truncated:true});
    assert.equal(calls,2);
    assert.ok(aborted);
  }
  await assert.rejects(collectDungeonView(assert.fail,query,{concurrency:3}),/Invalid dungeon concurrency/);
});

test('parallel requests include all possible centres of the same sources within the world border',async()=>{
  for(const x of [-30000000,-257,-248,-8,0,7,8,9,255,256,263,264,29999999]){
    const bounds={minX:x,maxX:x+1,minZ:-x-1,maxZ:-x};
    const result=await collectDungeonView((_,region)=>{
      const b=region.bounds;
      assert.deepEqual(dungeonSourceBounds(b),dungeonSourceBounds(bounds));
      for(const axis of ['X','Z']){
        assert.ok(b['min'+axis]>=-30000000 && b['max'+axis]<=30000000);
        assert.ok(b['min'+axis]<=bounds['min'+axis] && b['max'+axis]>=bounds['max'+axis]);
      }
      return [{kind:DUNGEON_KIND,x,z:bounds.minZ},{kind:DUNGEON_KIND,x:x+1,z:bounds.minZ}];
    },{...query,bounds},{concurrency:2});
    assert.deepEqual(result.items,[{kind:DUNGEON_KIND,x,z:bounds.minZ}]);
  }
});
