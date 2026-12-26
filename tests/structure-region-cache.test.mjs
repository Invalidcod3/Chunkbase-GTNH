import test from 'node:test';
import assert from 'node:assert/strict';
import {testViewportScan} from './helpers/viewport-scan.mjs';
import {collectStagedStructureView,collectStructureView} from '../dist/engine/structure-query.js';
import {collectDungeonView,DUNGEON_KIND} from '../dist/engine/dungeon-query.js';
import {collectResourceView} from '../dist/engine/resource-query.js';
import {requestMapData} from '../dist/map-request.js';
import {createStructureRegionCache, createResourceRegionCache} from '../dist/structure-region-cache.js';

function setup(predict){
  const state={config:{},savedSpawn:null,view:{filtered:new Set()},worldRevision:0,regionWorldRevision:0,
    structureRegions:createStructureRegionCache(),resourceRegions:createResourceRegionCache(),workerClient:{request:predict}};
  state.request=(action,query,options)=>requestMapData(action,query,options,state);
  return state;
}
const query={dimension:'overworld',seed:'-9223372036854775807',bounds:{minX:-1024,minZ:-1024,maxX:1024,maxZ:1024}};
const viewport={viewportStructure:true};

test('dungeon reuse only contains centres in overlapping sources of the same world and filters',async()=>{
  const queries=[];
  const state=setup((_,q)=>{
    queries.push(q);
    const items=[12,30].map(x=>({kind:DUNGEON_KIND,x,y:23,z:9,source:'not sent'}));
    return {items:items.filter(m=>m.x>=q.bounds.minX),thaumcraftOresEnabled:true};
  });
  state.config={overworldGenerator:'rwg2-smooth-291'};
  const scan=(x,seed='5')=>collectDungeonView(
    (a,q,o)=>state.request(a,q,{...o,...viewport}),
    {...query,seed,bounds:{minX:x,maxX:x+32,minZ:8,maxZ:24}},{concurrency:2});
  await scan(8);
  await scan(24);
  assert.deepEqual(queries[1].dungeonReuse,[{area:{minX:0,maxX:1,minZ:0,maxZ:0},centres:[[30,23,9]]}]);
  assert.equal(state.view.thaumcraftOresEnabled,true);
  await scan(24,'6');
  state.view.filtered.add('VILLAGE');await scan(24);
  state.config={...state.config,mineshaftsEnabled:false};await scan(8);
  state.regionWorldRevision++;await scan(24);
  state.structureRegions.clear();await scan(8);
  assert.equal(queries.length,7);
  assert.ok(queries.slice(2).every(q=>!q.dungeonReuse));
});

test('empty dungeon areas are reusable but cancelled, truncated and evicted replies provide no coverage',async()=>{
  for(const scenario of ['empty','cancelled','truncated','evicted','legacy']){
    const cache=createStructureRegionCache({maxRegions:1});
    const config={overworldGenerator:scenario==='legacy'?'rwg2-smooth':'rwg2-smooth-291'};
    const region=i=>({...query,config,structureGroup:'dungeons',
      dungeonSources:{minX:i,maxX:i+1,minZ:0,maxZ:0},bounds:{minX:8+i*16,maxX:40+i*16,minZ:8,maxZ:24}});
    const controller=new AbortController();
    const first=cache.predict(1,region(0),controller.signal,()=>{
      if(scenario==='cancelled')controller.abort();
      return scenario==='truncated'?Object.assign([],{truncated:true}):[];
    });
    if(scenario==='cancelled')await assert.rejects(first,/CANCELLED/);
    else await first;
    if(scenario==='evicted')await cache.predict(1,region(10),null,()=>[]);
    let reuse;
    await cache.predict(1,region(1),null,q=>{reuse=q.dungeonReuse;return [];});
    assert.deepEqual(reuse,scenario==='empty'?[{area:region(0).dungeonSources,centres:[]}]:undefined,scenario);
  }
});

async function runView(request,base){
  const scan=(action,q,options)=>request(action,q,{...options,...viewport});
  const terrain=await collectStagedStructureView(scan,{...base,excludedKinds:[DUNGEON_KIND]},{centreFirst:true,concurrency:4});
  const dungeons=await collectDungeonView(scan,base);
  return [...terrain.items,...dungeons.items];
}
test('revisiting and panning reuse completed seed, terrain and dungeon regions including empty ones',async()=>{
  const calls=[];
  const predict=async(action,q)=>{
    const {minX:x,minZ:z}=q.bounds;
    const group=q.structureGroup||'terrain';
    calls.push(group);
    return z<0?[]:[{kind:group==='dungeons'?DUNGEON_KIND:group,subtype:'a',x,z},{kind:group==='dungeons'?DUNGEON_KIND:group,subtype:'b',x,z}];
  };
  const {request}=setup(predict);
  const cold=await runView(request,query);assert.equal(calls.length,132);
  calls.length=0;
  assert.deepEqual(await runView(request,query),cold);assert.equal(calls.length,0);
  const moved={...query,bounds:{...query.bounds,minX:-960,maxX:1088}};
  const pan=await runView(request,moved);
  assert.deepEqual(['seed','terrain','dungeons'].map(group=>calls.filter(c=>c===group).length),[4,16,16]);
  assert.deepEqual(pan,await runView(predict,moved));
});

test('world, seed, dimension, generation settings, groups, subtypes and exact bounds isolate predictions',async()=>{
  let calls=0;
  const state=setup(async()=>[{kind:'LANDMARK',x:0,z:0,id:++calls}]);
  const predict=async(q={})=>(await state.request('predictStructures',{...query,...q},viewport))[0].id;
  assert.equal(await predict(),1);
  assert.equal(await predict(),1);
  assert.equal(await predict({seed:'-9223372036854775806'}),2);
  assert.equal(await predict({dimension:'end'}),3);
  assert.equal(await predict({bounds:{...query.bounds,minX:-1023}}),4);
  assert.equal(await predict({structureGroup:'seed'}),5);
  assert.equal(await predict({excludedKinds:['ROGUELIKE_DUNGEON_DESERT','VILLAGE']}),6);
  assert.equal(await predict({excludedKinds:['VILLAGE','ROGUELIKE_DUNGEON_DESERT']}),6);
  assert.equal(await predict({excludedKinds:['ROGUELIKE_DUNGEON_JUNGLE','VILLAGE']}),7);
  state.config={...state.config,overworldGenerator:'rwg-alpha'};
  assert.equal(await predict(),8);
  state.worldRevision++;
  assert.equal(await predict(),8);
  state.regionWorldRevision++;
  assert.equal(await predict(),9);
  await state.request('retryPacks',{});
  assert.equal(await predict(),11);
});

test('spawn replacement uses the current record and resource and export requests still reach the worker',async()=>{
  const original={kind:'WORLD_SPAWN',x:0,z:0};
  let calls=0;
  const state=setup(async()=>{calls++;return [original];});
  const predict=()=>state.request('predictStructures',query,viewport);
  assert.deepEqual(await predict(),[original]);
  for(const x of [41,81]){
    state.savedSpawn={...original,seed:query.seed,x};
    assert.deepEqual(await predict(),[state.savedSpawn]);
  }
  state.savedSpawn=null;
  assert.deepEqual(await predict(),[original]);assert.equal(calls,1);
  await state.request('predictStructures',query,{priority:2});
  await state.request('predictStructures',query,{priority:2});
  await state.request('predictResources',query,viewport);
  await state.request('predictResources',query,viewport);
  assert.equal(calls,5);
});

test('truncating a view preserves the complete provider batch for a later larger limit',async()=>{
  let calls=0;
  const expected=Array.from({length:8},(_,x)=>({kind:'VILLAGE',x,z:0}));
  const state=setup(async()=>{calls++;return expected;});
  const q={...query,bounds:{minX:0,minZ:0,maxX:256,maxZ:256}};
  const request=(action,batch,options)=>state.request(action,batch,{...options,...viewport});
  assert.deepEqual(await collectStructureView(request,q,{limit:2}),{items:expected.slice(0,2),truncated:true});
  assert.deepEqual(await collectStructureView(request,q,{limit:8}),{items:expected,truncated:false});
  assert.equal(calls,1);
});

test('resource layers reuse raw batches after filtering, truncation and switching layers', async () => {
  const calls = [];
  const state = setup(async (action, q) => {
    const x = q.bounds.minX;
    calls.push([q.mode, x]);
    if (q.mode === 'FLUID') return [{kind:'FLUID_FIELD', id:'oil', x, z:0, amounts:Array(64).fill(125)}];
    return {items:['iron', 'copper'].map((id, i) => ({kind:'ORE_VEIN', id, x:x+8+i*48, z:8}))};
  });
  const scan = (action, q) => state.request(action, q, {viewportResource:true});
  const q = {...query, bounds:{minX:0, minZ:0, maxX:2048, maxZ:256}, mode:'ORES', includeTerrainStatus:true};
  const limited = await collectResourceView(scan, q, {limit:1});
  assert.equal(limited.truncated, true);
  assert.deepEqual(limited.items.map(r => r.id), ['iron']);
  const copper = await collectResourceView(scan, q, {select:items => items.filter(r => r.id === 'copper')});
  assert.deepEqual(copper.items.map(r => r.x), [56, 1080]);
  const fluidQuery = {...q, mode:'FLUID', includeTerrainStatus:false};
  const fluid = await collectResourceView(scan, fluidQuery);
  assert.deepEqual(fluid.items.map(r => r.amounts), [Array(64).fill(125), Array(64).fill(125)]);
  state.view.filtered.add('VILLAGE');
  const all = await collectResourceView(scan, q);
  assert.deepEqual(all.items.map(r => r.id), ['iron', 'copper', 'iron', 'copper']);
  assert.deepEqual(await collectResourceView(scan, fluidQuery), fluid);
  assert.deepEqual(calls, [['ORES',0], ['ORES',1024], ['FLUID',0], ['FLUID',1024]]);
});

test('cached structure regions keep the active provider warning alongside empty results',async()=>{
  let requests=0;
  const state=setup(async(action,q)=>{
    requests++;
    return q.includeStructureStatus?{items:[],thaumcraftOresEnabled:true}:[];
  });
  assert.deepEqual(await state.request('predictStructures',query,viewport),[]);
  assert.equal(state.view.thaumcraftOresEnabled,true);
  state.view.thaumcraftOresEnabled=false;
  assert.deepEqual(await state.request('predictStructures',query,viewport),[]);
  assert.equal(state.view.thaumcraftOresEnabled,true);
  assert.equal(requests,1);
  assert.deepEqual(await state.request('predictStructures',query),[]);
  assert.equal(requests,2);
});

test('resource cache retries unavailable providers and isolates status, seed, dimension, settings and pack reloads', async () => {
  const replies = [null, {items:[], terrainFallback:'biome-provider'}, {items:[], terrainFallback:'ore-table'}];
  let calls = 0;
  const state = setup(async (action, q) => {
    if (action === 'retryPacks') return;
    calls++;
    return replies.length ? replies.shift() : q.includeTerrainStatus ? {items:[]} : [];
  });
  const scan = (overrides = {}) => state.request('predictResources',
    {...query, mode:'ORES', includeTerrainStatus:true, ...overrides}, {viewportResource:true});
  assert.equal(await scan(), null);
  assert.equal((await scan()).terrainFallback, 'biome-provider');
  assert.equal((await scan()).terrainFallback, 'ore-table');
  assert.equal((await scan()).terrainFallback, 'ore-table');
  assert.deepEqual(await scan({includeTerrainStatus:false}), []);
  await scan({dimension:'nether'});
  await scan({seed:'7'});
  assert.equal(calls, 6);
  state.config = {...state.config, oreTerrainCheck:false};
  await scan();
  state.regionWorldRevision++;
  await scan();
  await state.request('retryPacks', {});
  await scan();
  assert.equal(calls, 9);
});

test('only shared icons in one ore reply count once towards the resource budget',async()=>{
  const icon='x'.repeat(2048), q={...query,mode:'ORES'};
  const ore={kind:'ORE_VEIN',x:-8,z:-8,id:'one',icon};
  const other={...ore,x:8,id:'two',icon:['x'.repeat(1024),'x'.repeat(1024)].join('')};
  for(const [row,callsExpected] of [[other,1],[{...other,icon:'y'+icon.slice(1)},2],
    [Object.freeze({...other}),2],[{...other,extra:[]},2]]) {
    const cache=createResourceRegionCache({maxBytes:6000});
    let calls=0;
    const scan=()=>cache.predict(1,q,null,()=>{calls++;return {items:[ore,row]};});
    assert.deepEqual((await scan()).items,[ore,row]);
    assert.deepEqual((await scan()).items,[ore,row]);
    assert.equal(calls,callsExpected);
  }
  const cache=createResourceRegionCache({maxBytes:6000});
  let calls=0;
  for(const seed of ['1','2','1'])
    await cache.predict(1,{...q,seed},null,()=>{calls++;return [ore,other];});
  assert.equal(calls,3);
});

test('a fluid field that exceeds the resource byte budget is recomputed', async () => {
  const cache = createResourceRegionCache({maxBytes:1024});
  let calls = 0;
  const q = {...query, mode:'FLUID'};
  const scan = () => cache.predict(1, q, null, () => {
    calls++;
    return [0,128].map(x => ({kind:'FLUID_FIELD', x, z:0, amounts:Array(64).fill(125)}));
  });
  await scan();
  await scan();
  assert.equal(calls, 2);
});

test('retry failed, malformed and cancelled batches and ignore old results after a cache reset',async()=>{
  const cache=createStructureRegionCache(),controller=new AbortController();
  const run=(fn,signal)=>cache.predict(1,query,signal,fn);
  await assert.rejects(run(async()=>{throw Error('failed');}),/failed/);
  assert.equal(await run(async()=>null),null);
  assert.deepEqual(await run(async()=>[null]),[null]);
  const partial=Object.assign([],{truncated:true});
  assert.equal(await run(async()=>partial),partial);
  let finish;
  const pending=run(()=>new Promise(resolve=>finish=resolve),controller.signal);
  controller.abort();finish([]);
  await assert.rejects(pending,/CANCELLED/);
  const old=run(()=>new Promise(resolve=>finish=resolve));
  cache.clear();
  const fresh=[{kind:'VILLAGE',x:0,z:0}];
  assert.equal(await run(()=>fresh),fresh);
  finish([]);
  await old;
  assert.equal(await run(assert.fail),fresh);
  await assert.rejects(run(assert.fail,controller.signal),/CANCELLED/);
});

test('LRU bounds both the number of empty regions and the number of retained markers',async()=>{
  const cache=createStructureRegionCache({maxRegions:2,maxMarkers:3});
  const calls=[];
  const run=(x,n)=>cache.predict(1,{...query,bounds:{minX:x,maxX:x+1,minZ:0,maxZ:1}},null,()=>{
    calls.push(x);return Array.from({length:n},(_,y)=>({kind:'VILLAGE',x,y,z:0}));
  });
  await run(0,0);await run(1,0);await run(0,0);await run(2,0);await run(1,0);
  assert.deepEqual(calls,[0,1,2,1]);
  await run(3,2);await run(4,2);await run(3,2);
  assert.deepEqual(calls.slice(-3),[3,4,3]);
  await run(5,4);await run(5,4);await run(3,2);
  assert.deepEqual(calls.slice(-3),[3,5,5]);
});

test('byte budget includes marker contents and filter keys even for an empty result',async()=>{
  const cache=createStructureRegionCache({maxBytes:2048});
  const calls=[];
  const run=(x,source,excludedKinds=[])=>cache.predict(1,{...query,excludedKinds,bounds:{minX:x,minZ:0,maxX:x+1,maxZ:1}},null,()=>{
    calls.push(x);return source?[{kind:'VILLAGE',x,z:0,source}]:[];
  });
  const medium='x'.repeat(600),large='x'.repeat(2048);
  await run(1,medium);await run(1,medium);await run(2,medium);await run(1,medium);
  assert.deepEqual(calls,[1,2,1]);
  await run(3,large);await run(3,large);
  await run(4,'',[large]);await run(4,'',[large]);await run(1,medium);
  assert.deepEqual(calls,[1,2,1,3,3,4,4]);
});

test('a long run of cache hits lets the browser deliver cancellation',async t=>{
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const cache=createStructureRegionCache(),controller=new AbortController();
  await cache.predict(1,query,controller.signal,()=>[]);
  setTimeout(()=>controller.abort(),0);now=30;
  await assert.rejects(cache.predict(1,query,controller.signal,assert.fail),/CANCELLED/);
});

function setupViewport(predict, onBatch, onError=assert.fail) {
  const state = setup(predict);
  const scan = testViewportScan({
    request:state.request, now:()=>100, onBatch, onError,
    onComplete:result=>{ state.completed = result.items; },
  });
  const refresh = () => scan.refresh({...query,mode:'STRUCTURE'}, {showStructures:true,filtered:state.view.filtered});
  return {scan, refresh, state};
}
test('an entirely cached viewport publishes each phase immediately and finishes without redrawing for every region',async()=>{
  const draws=[];
  const {refresh,state}=setupViewport(async(action,q)=>[{kind:q.structureGroup==='dungeons'?DUNGEON_KIND:'VILLAGE',x:q.bounds.minX,z:q.bounds.minZ}],
    markers=>draws.push(markers.length));
  await refresh();
  draws.length=0;
  await refresh();
  assert.deepEqual(draws,[1,4,5,68]);
  assert.equal(state.completed.length,68);
});

test('a failed dungeon batch preserves every completed marker even between display updates',async()=>{
  let failure, retained;
  let dungeonCalls=0;
  const {scan,refresh}=setupViewport(async(action,q)=>{
    const dungeon=q.structureGroup==='dungeons';
    if(dungeon&&++dungeonCalls===3)throw Error('Cave failed');
    return [{kind:dungeon?DUNGEON_KIND:'VILLAGE',x:q.bounds.minX,z:q.bounds.minZ}];
  },()=>{},(error,partial)=>{ failure = error.message; retained = partial; });
  await refresh();
  assert.equal(failure,'Cave failed');assert.equal(scan.loadedBounds,null);
  assert.equal(retained.length,6);
  assert.equal(retained.filter(m=>m.kind===DUNGEON_KIND).length,2);
});
