import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorldControls} from '../dist/world-controls.js';
import {validateConfig} from '../dist/engine/config.js';
import {exportFixture} from './helpers/map-exports.mjs';

function setup(draft='invalid') {
  const elements = {}, $ = id => elements[id] ??= {};
  $('seed').value = draft;
  $('dimension').value = 'end';
  $('marker-mode').value = 'STRUCTURE';
  const state = {
    seed:'0', dimension:'end', config:validateConfig({schemaVersion:2}), worldRevision:3, regionWorldRevision:3,
    commits:0, savedPreferences:0, spawnImportRevision:0, toasts:[],
    view:{seed:'0', dimension:'end', markerMode:'STRUCTURE', setWorld(seed,dimension){this.seed=seed;this.dimension=dimension;}},
  };
  const controls = createWorldControls({
    $, view:state.view, getWorld:()=>state, commitWorld:world=>{ Object.assign(state,world); state.commits++; },
    clearSavedSpawn:()=>{ state.savedSpawn=null; state.spawnImportRevision++; },
    renderWorld(){}, savePreferences:()=>state.savedPreferences++, toast:message=>state.toasts.push(message),
  });
  controls.bindGeneratorSelectors();
  Object.assign(state,controls);
  return {state,elements};
}

test('invalid draft seeds never change the active dimension, mode, config or request revision',async()=>{
  for(const draft of ['', 'not a seed', '9223372036854775808', '-9223372036854775809']) {
    const {state:s,elements:e}=setup(draft),config=JSON.stringify(s.config);
    e.dimension.value='moon';e.dimension.onchange();
    assert.equal(s.dimension,'end');assert.equal(e.dimension.value,'end');assert.equal(s.view.dimension,'end');
    e['marker-mode'].value='FLUID';e['marker-mode'].onchange();
    assert.equal(s.view.markerMode,'STRUCTURE');assert.equal(e['marker-mode'].value,'STRUCTURE');
    e.chaos.checked=false;e['chaos-separation'].value='20000';e.chaos.onchange();
    e['config-file'].files=[{size:100,text:async()=>JSON.stringify({schemaVersion:2,chaosSeparation:30000,dimensionIds:{moon:99}})}];
    await e['config-file'].onchange();
    assert.equal(JSON.stringify(s.config),config);assert.equal(s.worldRevision,3);assert.equal(s.commits,0);
    assert.equal(e['seed'].value,draft);assert.ok(s.toasts.every(m=>m!=='已导入环境配置'));
  }
});

test('switching layers retires active queries but keeps completed regions for the same world', () => {
  const {state} = setup('0');
  state.loadWorld({markerMode:'ORES'});
  state.loadWorld({markerMode:'STRUCTURE'});
  assert.equal(state.worldRevision, 5);
  assert.equal(state.regionWorldRevision, 3);
  state.loadWorld({dimension:'overworld'});
  assert.equal(state.regionWorldRevision, state.worldRevision);
});

test('generator changes discard old tiles/spawn, preserve coordinates and seed, and persist only successful changes',()=>{
  const {state:s,elements:e}=setup('9007199254740993');
  s.savedSpawn={seed:'9007199254740993',x:1,z:2};s.view.x=-2048;s.view.z=4096;s.view.level=3;
  let options;s.view.setWorld=(seed,dimension,opts)=>{options=opts;};
  e['overworld-generator'].value='rwg-alpha';e['overworld-generator'].onchange();
  assert.equal(s.config.overworldGenerator,'rwg-alpha');assert.equal(s.seed,'9007199254740993');
  assert.equal(s.dimension,'end');assert.deepEqual([s.view.x,s.view.z,s.view.level],[-2048,4096,3]);
  assert.equal(options.preserveBiomes,false);assert.equal(s.commits,1);assert.equal(s.savedPreferences,1);
  assert.equal(s.savedSpawn,null);assert.equal(s.spawnImportRevision,1);assert.equal(e['clear-saved-spawn'].hidden,true);
  e.seed.value='invalid';e['overworld-generator'].value='rwg2-smooth';e['overworld-generator'].onchange();
  assert.equal(s.config.overworldGenerator,'rwg-alpha');assert.equal(e['overworld-generator'].value,'rwg-alpha');
  assert.equal(s.commits,1);assert.equal(s.savedPreferences,1);
});

test('ore and terrain versions change independently and preserve the biome map on an ore-only switch',()=>{
  const {state:s,elements:e}=setup('0');
  let options;
  s.view.setWorld=(_seed,_dim,o)=>{options=o;};
  e['overworld-generator'].value='rwg-alpha';e['overworld-generator'].onchange();
  assert.equal(s.config.oreGenerator,'gt-2.9');
  s.savedSpawn={seed:'0',x:1,z:2};
  const revision=s.regionWorldRevision;
  e['ore-generator'].value='gt-2.8.4';e['ore-generator'].onchange();
  assert.equal(s.config.overworldGenerator,'rwg-alpha');
  assert.equal(s.config.oreGenerator,'gt-2.8.4');
  assert.ok(s.regionWorldRevision>revision);
  assert.equal(options.preserveBiomes,true);
  assert.equal(s.savedSpawn.x,1);
  e['notice-overworld-generator'].value='rwg2-smooth-291';e['notice-overworld-generator'].onchange();
  assert.equal(e['ore-generator'].value,'gt-2.8.4');
  e.seed.value='invalid';e['ore-generator'].value='gt-2.9';e['ore-generator'].onchange();
  assert.equal(e['ore-generator'].value,'gt-2.8.4');
  assert.equal(s.savedPreferences,3);
  assert.equal(validateConfig({schemaVersion:2,overworldGenerator:'rwg-alpha'}).oreGenerator,'gt-2.8.4');
  for(const oreGenerator of [null,'invalid',3])
    assert.throws(()=>validateConfig({schemaVersion:2,oreGenerator}),/矿脉生成算法/);
});

test('notice, update and settings selectors commit and roll back together',()=>{
  const ids=['overworld-generator','notice-overworld-generator','update-overworld-generator'];
  for(const id of ids){
    const {state:s,elements:e}=setup('-863592958400900545');
    s.config.overworldGenerator='rwg-alpha';s.syncOverworldControls();
    assert.ok(ids.every(key=>e[key].value==='rwg-alpha'),'restores the saved mode');
    e[id].value='rwg2-smooth';e[id].onchange();
    assert.equal(s.config.overworldGenerator,'rwg2-smooth');assert.equal(s.savedPreferences,1);
    assert.ok(ids.every(key=>e[key].value==='rwg2-smooth'));
    e.seed.value='invalid';e[id].value='rwg-alpha';e[id].onchange();
    assert.equal(s.config.overworldGenerator,'rwg2-smooth');assert.equal(s.savedPreferences,1);
    assert.ok(ids.every(key=>e[key].value==='rwg2-smooth'));
  }
});

test('a corrected seed and selected dimension commit together and cancel previous work once',()=>{
  const {state:s,elements:e}=setup();e.dimension.value='moon';e.dimension.onchange();
  e.seed.value='9007199254740993';e.dimension.value='moon';e.dimension.onchange();
  assert.equal(s.seed,'9007199254740993');assert.equal(s.view.seed,s.seed);assert.equal(s.dimension,'moon');assert.equal(s.view.dimension,s.dimension);
  assert.equal(s.worldRevision,4);assert.equal(s.commits,1);
  e['marker-mode'].value='ORES';e['marker-mode'].onchange();assert.equal(s.view.markerMode,'ORES');assert.equal(s.commits,2);
});

test('successful config import commits the exact validated config and synchronizes controls',async()=>{
  const {state:s,elements:e}=setup('-17');
  e['config-file'].files=[{size:100,text:async()=>JSON.stringify({schemaVersion:2,chaosEnabled:false,chaosSeparation:12345})}];
  await e['config-file'].onchange();
  assert.equal(s.config.chaosSeparation,12345);assert.equal(e['chaos-separation'].value,12345);assert.equal(e.chaos.checked,false);
  assert.equal(s.seed,'-17');assert.equal(s.commits,1);assert.equal(s.toasts.at(-1),'已导入环境配置');
});

test('the biome export records the aligned raster separately from the requested view',async()=>{
  const bounds={minX:1,minZ:-517,maxX:1281,maxZ:83};
  let sent;
  const f=exportFixture({bounds,seed:'9007199254740993',dimension:'twilight',request:async(action,q)=>{
    assert.equal(action,'sampleBiomes');sent=q;return new Uint16Array(q.width*q.height);
  }});
  await f.$('export-biomes').onclick();
  const exported=JSON.parse(f.downloads[0].content);
  assert.equal(sent.x,0);assert.equal(sent.z,-520);assert.equal(sent.step,4);
  assert.deepEqual(exported.requestedBounds,bounds);assert.equal(exported.x,sent.x);assert.equal(exported.z,sent.z);
  assert.equal(exported.indices.length,exported.width*exported.height);
  assert.equal(f.$('export-biomes').disabled,false);
});

test('PNG waits for the current viewport marker batches, then allows a completed boundary map',()=>{
  const bounds={minX:29999000,minZ:0,maxX:30000000,maxZ:512};
  const f=exportFixture({bounds,mode:'ORES'});
  Object.assign(f.view,{showStructures:false,isFullyLoaded:()=>true,draw(){},canvas:{toBlob:fn=>fn('png')}});
  f.$('progress').hidden=false;
  f.$('screenshot').onclick();assert.equal(f.downloads.length,0);assert.equal(f.messages.length,1);
  f.$('progress').hidden=true;f.viewportScan.loadedBounds={...bounds,minX:29998000};
  f.$('screenshot').onclick();assert.equal(f.downloads.length,0);
  f.viewportScan.loadedBounds=bounds;f.$('screenshot').onclick();assert.equal(f.downloads.length,1);
});
