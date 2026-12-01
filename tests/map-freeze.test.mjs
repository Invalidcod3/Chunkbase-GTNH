import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {MapView} from '../dist/map.js';
import {collectStructureView} from '../dist/engine/structure-query.js';
import {collectResourceView} from '../dist/engine/resource-query.js';

const settle = () => new Promise(setImmediate);
const bounds = {minX:0,minZ:0,maxX:128,maxZ:128};
function map(request = assert.fail) {
  return Object.assign(Object.create(MapView.prototype), {
    request, showBiomes:true, showStructures:true, markerMode:'STRUCTURE',
    width:128, height:128, scale:1, targetScale:1, level:-16, x:64, z:64,
    generation:1, seed:'0', dimension:'overworld', tiles:new Map(), pending:new Set(),
    tileControllers:new Map(), failedTiles:new Map(), markers:[], resources:[],
    filtered:new Set(), pointers:new Map(), velocity:{x:0,z:0}, onViewport(){}, onSelect(){},
  });
}

test('freeze cancels pending tiles, ignores late completion, retains cache and suppresses zoom/pan work', async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const requests=[];
  const view=map((action,query,options)=>new Promise(resolve=>requests.push({query,options,resolve})));
  const cached={tx:0,tz:0,step:2,data:Uint16Array.of(17),query:{x:0,z:0,width:1,height:1,step:256},preview:false};
  view.tiles.set('2:0:0',cached);
  let scans=0;view.onViewport=()=>scans++;
  view.ensureTiles();assert.equal(requests.length,1);
  view.changed();view.setFrozen(true);
  assert.ok(requests[0].options.signal.aborted);
  assert.equal(view.pending.size,0);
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
  const view=map();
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
  const view=map(),events=[];view.onFreezeChange=f=>events.push(f);
  view.setFrozen(true);view.setFrozen(true);
  view.setWorld('123','nether');
  assert.deepEqual(events,[true,false]);assert.equal(view.frozen,false);
  assert.equal(view.seed,'123');assert.equal(view.dimension,'nether');
  assert.equal(view.tiles.size,0);
});

test('page suspension and resume do not unlock a manually frozen map', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const requestFrame=globalThis.requestAnimationFrame,cancelFrame=globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
  t.after(()=>{globalThis.requestAnimationFrame=requestFrame;globalThis.cancelAnimationFrame=cancelFrame;});
  const view=map();view.canvas={width:128,height:128};view.resize=()=>{};
  let scans=0;view.onViewport=()=>scans++;
  view.setFrozen(true);view.setSuspended(true);view.setSuspended(false);
  t.mock.timers.tick(1000);assert.equal(view.frozen,true);assert.equal(scans,0);
  view.setFrozen(false);t.mock.timers.tick(140);assert.equal(scans,1);
});

const app=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
const scans=app.slice(app.indexOf('function invalidateMarkers('),app.indexOf('function renderFilters('));
for(const mode of ['STRUCTURE','ORES','FLUID'])test(`freeze retains ${mode} points, rejects late batches and restarts only after resume`,async()=>{
  const original=[{kind:'VILLAGE',id:'iron',x:8,z:8}];let finish,calls=0;
  const state={structureRevision:0,worldRevision:0,markerController:null,loadedBounds:bounds,resourcesTruncated:false,structuresTruncated:false,
    seed:'0',dimension:'overworld',config:{overworldGenerator:'rwg-alpha'},language:'zh',AbortController,collectStructureView,collectResourceView,DUNGEON_KIND:'VANILLA_SPAWNER_DUNGEON',kinds:{},markerTypeKey:m=>m.kind,
    view:{markerMode:mode,showStructures:true,markers:original,resources:original,resourceFilter:{},filtered:new Set(['VANILLA_SPAWNER_DUNGEON'])},
    $:()=>({}),updateCount(){},renderFilters(){},resourceStatus(){},resourceMatches:()=>true,toast:assert.fail,
    request:()=>{calls++;return new Promise(resolve=>finish=resolve);}};
  vm.createContext(state);vm.runInContext(scans,state);
  const running=state.refreshStructures(bounds);await settle();
  state.view.frozen=true;state.invalidateMarkers();
  await state.refreshStructures(bounds);assert.equal(calls,1);
  finish([{kind:'VILLAGE',id:'copper',x:16,z:16}]);await running;
  assert.equal(state.view.markers,original);assert.equal(state.view.resources,original);
  state.view.frozen=false;const resumed=state.refreshStructures(bounds);await settle();
  assert.equal(calls,2);finish([]);await resumed;
  assert.equal(state.loadedBounds,bounds);
});
