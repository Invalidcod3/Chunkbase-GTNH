import test from 'node:test';
import assert from 'node:assert/strict';
import {mapHarness} from './helpers/map-view.mjs';
import {DUNGEON_KIND} from '../dist/engine/dungeon-query.js';
import {testViewportScan} from './helpers/viewport-scan.mjs';

const settle = () => new Promise(setImmediate);
const bounds = {minX:0,minZ:0,maxX:128,maxZ:128};
function createMap(t, request = assert.fail) {
  const {map} = mapHarness(t,{request,width:128,height:128});
  map.restorePosition({x:64,z:64,level:-16});
  map.setWorld('0','overworld');
  return map;
}

test('freeze cancels pending tiles, ignores late completion, retains cache and suppresses zoom/pan work', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const requests=[];
  const view=createMap(t,(action,query,options)=>new Promise(resolve=>requests.push({query,options,resolve})));
  const cached={tx:0,tz:0,step:2,data:Uint16Array.of(17),query:{x:0,z:0,width:1,height:1,step:256},preview:false};
  view.tiles.set('2:0:0',cached);
  let scans=0;view.onViewport=()=>scans++;
  view.ensureTiles();assert.equal(requests.length,1);
  view.changed();view.setFrozen(true);
  assert.ok(requests[0].options.signal.aborted);
  assert.equal(view.tileScheduler.pendingCount,0);
  requests[0].resolve(Uint16Array.of(99));await settle();
  view.zoom(-8);view.scale=view.targetScale;view.goto(96,96);
  view.ensureTiles();t.mock.timers.tick(1000);
  assert.equal(requests.length,1);assert.equal(scans,0);
  assert.equal(view.tiles.get('2:0:0'),cached);
  assert.equal(view.biomeAt(96,96),17);
  view.setFrozen(false);t.mock.timers.tick(140);
  assert.equal(scans,1);
  view.ensureTiles();assert.ok(requests.length>1,'resume loads the new scale/viewport');
  view.cancelTiles();
});

test('frozen sample precedence and point selection survive zooming and panning', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const view=createMap(t);
  const exact={tx:0,tz:0,step:1,query:{x:0,z:0,width:128,height:128,step:1},data:new Uint16Array(128*128).fill(1)};
  const coarse={tx:0,tz:0,step:2,query:{x:0,z:0,width:128,height:128,step:2},data:new Uint16Array(128*128).fill(2)};
  view.tiles.set('1:0:0',exact);view.tiles.set('2:0:0',coarse);
  const point={kind:'VILLAGE',x:80,z:80};view.markers=[point];
  let chosen;view.onSelect=marker=>chosen=marker;
  view.setFrozen(true);view.scale=0.5;view.goto(80,80);
  assert.equal(view.biomeAt(80,80),1,'zoom cannot reorder overlapping frozen tiles');
  view.select(view.world(64,64));assert.equal(chosen,point);
  assert.equal(view.selected,point);assert.deepEqual(view.screen(80,80),{x:64,y:64});
  view.setFrozen(false);
  assert.equal(view.biomeAt(80,80),2,'normal target-scale precedence resumes');
});

test('world changes leave freeze mode and discard old data; repeated freeze is idempotent', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const view=createMap(t),events=[];view.onFreezeChange=f=>events.push(f);
  view.setFrozen(true);view.setFrozen(true);
  view.setWorld('123','nether');
  assert.deepEqual(events,[true,false]);assert.equal(view.frozen,false);
  assert.equal(view.seed,'123');assert.equal(view.dimension,'nether');
  assert.equal(view.tiles.size,0);
});

test('page suspension and resume do not unlock a manually frozen map', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const view=createMap(t);
  let scans=0;view.onViewport=()=>scans++;
  view.setFrozen(true);view.setSuspended(true);view.setSuspended(false);
  t.mock.timers.tick(1000);assert.equal(view.frozen,true);assert.equal(scans,0);
  view.setFrozen(false);t.mock.timers.tick(140);assert.equal(scans,1);
});

test('provider recovery preserves the frozen snapshot and replaces native samples on thaw', async t => {
  const requests=[];
  const view=createMap(t,async (_action,q)=>{
    requests.push(q);
    return new Uint16Array(q.width*q.height).fill(23);
  });
  view.progressive=false;
  view.gpuRenderer={active:true};
  const cached={tx:0,tz:0,step:1,query:{x:0,z:0,width:128,height:128,step:1},data:new Uint16Array(128*128).fill(7)};
  view.tiles.set('1:0:0',cached);
  view.setFrozen(true);
  view.retryFailedTiles({sourceChanged:true});
  view.ensureTiles();
  assert.equal(view.frozen,true);
  assert.equal(view.biomeAt(64,64),7);
  assert.equal(requests.length,0);
  view.setFrozen(false);
  assert.equal(view.isFullyLoaded(),false);
  view.ensureTiles();
  await settle();
  assert.equal(requests.length,1);
  assert.equal(view.biomeAt(64,64),23);
});

for (const mode of ['STRUCTURE','ORES','FLUID']) test(`freeze retains ${mode} points, rejects late batches and restarts only after resume`, async()=>{
  const original = [{kind:'VILLAGE',id:'iron',x:8,z:8}];
  const q = {seed:'0',dimension:'overworld',mode,bounds};
  const options = {showStructures:true,filtered:new Set([DUNGEON_KIND])};
  let visible = original, finish, calls = 0;
  const scan = testViewportScan({
    onBatch:items => { visible = items; },
    onComplete:result => { visible = result.items; },
    request:()=>{ calls++; return new Promise(resolve=>{ finish = resolve; }); },
  });
  const running = scan.refresh(q,options);
  scan.invalidate();
  await scan.refresh(q,{...options,frozen:true});
  assert.equal(calls,1);
  finish([{kind:'VILLAGE',id:'copper',x:16,z:16}]);
  await running;
  assert.equal(visible,original);
  const resumed = scan.refresh(q,options);
  assert.equal(calls,2);
  finish([]);
  await resumed;
  assert.deepEqual(visible,[]);
  assert.equal(scan.loadedBounds,bounds);
});
