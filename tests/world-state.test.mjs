import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {supportsOreTerrain} from '../dist/engine/overworld.js';
import {parseSeed} from '../dist/engine/random.js';
import {validateConfig} from '../dist/engine/config.js';
import {biomeExportQuery} from '../dist/engine/biome-query.js';
import {ExportJob} from '../dist/export-job.js';

const source=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
test('the notice entry can run while the map application is still downloading',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const scripts=[...html.matchAll(/<script type="module" src="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(scripts,['./startup-notices.js','./app.js']);
  assert.doesNotMatch(source,/showStartupNotice\(/);
});
// Exercise the actual application event handlers, including their commit order.
const notices=await readFile(new URL('../dist/startup-notices.js',import.meta.url),'utf8');
function section(start,end,script=source) {
  const a=script.indexOf(start),b=script.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a);return script.slice(a,b);
}
function setup(draft='invalid') {
  const elements=Object.fromEntries(['seed','dimension','marker-mode','chaos','chaos-separation','detail','biome-name','config-file','overworld-generator','notice-overworld-generator','update-overworld-generator','clear-saved-spawn'].map(id=>[id,{}]));
  elements['ore-terrain-check']={};
  elements['ore-terrain-setting']={};
  Object.assign(elements.seed,{value:draft});Object.assign(elements.dimension,{value:'end'});Object.assign(elements['marker-mode'],{value:'STRUCTURE'});
  const state={supportsOreTerrain,parseSeed,validateConfig,$:id=>elements[id],seed:'0',dimension:'end',config:validateConfig({schemaVersion:2}),worldRevision:3,regionWorldRevision:3,structureRevision:5,loadedBounds:{},resourcesTruncated:true,resets:0,toasts:[],view:{seed:'0',dimension:'end',markerMode:'STRUCTURE',setWorld(seed,dimension){this.seed=seed;this.dimension=dimension;},goto(){throw new Error('unexpected navigation');}},toast:message=>state.toasts.push(message),applyColors(){},workerClient:{reset(){state.resets++;}},worldText(){},renderFilters(){}};
  vm.createContext(state);
  state.syncOverworldMode=()=>state.syncOverworldControls();
  state.renderCapabilities=()=>{};
  state.spawnImportRevision=0;state.savedSpawn=null;
  state.savedPreferences=0;state.savePreferences=()=>state.savedPreferences++;
  vm.runInContext([
    section('const overworldSelectIds =', 'function syncOverworldMode'),
    section('function loadWorld(', 'async function refreshStructures'),
    section('$("dimension").onchange', 'function resourceFilterChanged'),
    section('function updateConfig()', '$("config-download").onclick'),
    section('for (const id of overworldSelectIds) $(id).onchange', 'syncOverworldMode();'),
  ].join('\n'),state);
  return {state,elements};
}

test('invalid draft seeds never change the active dimension, mode, config or request revision',async()=>{
  for(const draft of ['', 'not a seed', '9223372036854775808', '-9223372036854775809']) {
    const {state:s,elements:e}=setup(draft),config=JSON.stringify(s.config);
    e.dimension.value='moon';e.dimension.onchange();
    assert.equal(s.dimension,'end');assert.equal(e.dimension.value,'end');assert.equal(s.view.dimension,'end');
    e['marker-mode'].value='FLUID';e['marker-mode'].onchange();
    assert.equal(s.view.markerMode,'STRUCTURE');assert.equal(e['marker-mode'].value,'STRUCTURE');
    e.chaos.checked=false;e['chaos-separation'].value='20000';s.updateConfig();
    e['config-file'].files=[{size:100,text:async()=>JSON.stringify({schemaVersion:2,chaosSeparation:30000,dimensionIds:{moon:99}})}];
    await e['config-file'].onchange();
    assert.equal(JSON.stringify(s.config),config);assert.equal(s.worldRevision,3);assert.equal(s.structureRevision,5);assert.equal(s.resets,0);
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
  assert.equal(options.preserveBiomes,false);assert.equal(s.resets,1);assert.equal(s.savedPreferences,1);
  assert.equal(s.savedSpawn,null);assert.equal(s.spawnImportRevision,1);assert.equal(e['clear-saved-spawn'].hidden,true);
  e.seed.value='invalid';e['overworld-generator'].value='rwg2-smooth';e['overworld-generator'].onchange();
  assert.equal(s.config.overworldGenerator,'rwg-alpha');assert.equal(e['overworld-generator'].value,'rwg-alpha');
  assert.equal(s.resets,1);assert.equal(s.savedPreferences,1);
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

function noticeSetup(values=new Map()){
  const shown=[],close={},elements={};
  const state={localStorage:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)},
    $:id=>elements[id]??=( {showModal:()=>shown.push(id),addEventListener:(event,fn)=>{assert.equal(event,'close');close[id]=fn;}})};
  state.showUsageNotes=()=>state.$('notice-dialog').showModal();
  vm.createContext(state);vm.runInContext(section('const noticeSeenKey =','$("notice-open").onclick',notices),state);
  return {state,shown,close,elements};
}

test('new visitors see usage notes once without a duplicate update on the next visit',()=>{
  const saved=new Map(),first=noticeSetup(saved);first.state.showStartupNotice();
  assert.deepEqual(first.shown,['notice-dialog']);assert.equal(saved.size,0);
  first.close['notice-dialog']();
  assert.equal(saved.get('amidst-update-seen'),'0.3.0');
  const next=noticeSetup(saved);next.state.showStartupNotice();assert.deepEqual(next.shown,[]);
});

test('returning visitors see this update until acknowledged, independently of usage notes',()=>{
  for(const lastSeen of [undefined,'previous-update','rwg2-smooth-1','0.2.0','0.2.1','0.2.2']){
    const saved=new Map([['amidst-notice-seen','true']]);
    if(lastSeen!==undefined)saved.set('amidst-update-seen',lastSeen);
    const first=noticeSetup(saved);first.state.showStartupNotice();assert.deepEqual(first.shown,['update-dialog']);
    assert.equal(first.elements['update-v022'].hidden,lastSeen==='0.2.2');
    assert.equal(first.elements['update-v021'].hidden,['0.2.1','0.2.2'].includes(lastSeen));
    assert.equal(first.elements['update-v020'].hidden,['rwg2-smooth-1','0.2.0','0.2.1','0.2.2'].includes(lastSeen));
    assert.equal(saved.get('amidst-update-seen'),lastSeen,'opening does not acknowledge the update');
    const unacknowledged=noticeSetup(saved);unacknowledged.state.showStartupNotice();assert.deepEqual(unacknowledged.shown,['update-dialog']);
    unacknowledged.close['update-dialog']();
    assert.equal(saved.get('amidst-update-seen'),'0.3.0');
    const next=noticeSetup(saved);next.state.showStartupNotice();assert.deepEqual(next.shown,[]);
    next.state.showUpdateNotes();assert.deepEqual(next.shown,['update-dialog']);
    assert.equal(next.elements['update-v022'].hidden,true);
    assert.equal(next.elements['update-v021'].hidden,true);
    assert.equal(next.elements['update-v020'].hidden,true,'manual reopening only shows the latest version after acknowledgement');
  }
});

test('reopening usage notes for returning visitors does not mark an unread update as read',()=>{
  const saved=new Map([['amidst-notice-seen','true'],['amidst-update-seen','rwg2-smooth-1']]);
  const current=noticeSetup(saved);current.close['notice-dialog']();
  assert.equal(saved.get('amidst-update-seen'),'rwg2-smooth-1');
  current.state.showStartupNotice();assert.deepEqual(current.shown,['update-dialog']);
});

test('the latest notes show both screenshots and keep the generator selector outside the release history',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const dialog=section('<dialog id="update-dialog"','</dialog>',html);
  const current=section('id="update-v030-title"','</section>',dialog);
  assert.deepEqual([...current.matchAll(/<img src="([^"]+)"/g)].map(m=>m[1]),[
    './assets/releases/v0.3.0/map-context-menu.png','./assets/releases/v0.3.0/ore-verification.png',
  ]);
  assert.ok(current.includes('<strong data-i18n="updateV030Ranking">'));
  const previous=section('id="update-v022"','</section>',dialog);
  assert.ok(previous.includes('已支持2.9.1的世界生成。'));
  assert.ok(dialog.indexOf(current)<dialog.indexOf(previous));
  assert.ok(dialog.indexOf('id="update-overworld-generator"')>dialog.lastIndexOf('</section>'));
  assert.equal(dialog.match(/id="update-overworld-generator"/g).length,1);
  const history=section('id="update-v021"','id="update-v020"',dialog);
  assert.ok(dialog.indexOf(current)<dialog.indexOf(history));
  assert.ok(history.includes('冻结渲染：'));assert.ok(history.includes('智能底图筛选：'));
  assert.ok(section('id="update-v020"','</section>',dialog).includes('data-i18n="updateRwg2Features"'));
});

test('blocked browser storage does not prevent opening or closing startup notes',()=>{
  const {state,shown,close}=noticeSetup();
  state.localStorage={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
  state.showStartupNotice();assert.deepEqual(shown,['notice-dialog']);
  assert.doesNotThrow(()=>close['notice-dialog']());assert.doesNotThrow(()=>close['update-dialog']());
});

test('a corrected seed and selected dimension commit together and cancel previous work once',()=>{
  const {state:s,elements:e}=setup();e.dimension.value='moon';e.dimension.onchange();
  e.seed.value='9007199254740993';e.dimension.value='moon';e.dimension.onchange();
  assert.equal(s.seed,'9007199254740993');assert.equal(s.view.seed,s.seed);assert.equal(s.dimension,'moon');assert.equal(s.view.dimension,s.dimension);
  assert.equal(s.worldRevision,4);assert.equal(s.resets,1);assert.equal(s.loadedBounds,null);assert.equal(s.resourcesTruncated,false);
  e['marker-mode'].value='ORES';e['marker-mode'].onchange();assert.equal(s.view.markerMode,'ORES');assert.equal(s.resets,2);
});

test('successful config import commits the exact validated config and synchronizes controls',async()=>{
  const {state:s,elements:e}=setup('-17');
  e['config-file'].files=[{size:100,text:async()=>JSON.stringify({schemaVersion:2,chaosEnabled:false,chaosSeparation:12345})}];
  await e['config-file'].onchange();
  assert.equal(s.config.chaosSeparation,12345);assert.equal(e['chaos-separation'].value,12345);assert.equal(e.chaos.checked,false);
  assert.equal(s.seed,'-17');assert.equal(s.resets,1);assert.equal(s.toasts.at(-1),'已导入环境配置');
});

test('the actual biome export handler records the aligned raster separately from the requested view',async()=>{
  const elements={'export-biomes':{}},bounds={minX:1,minZ:-517,maxX:1281,maxZ:83};
  let sent,exported;
  const state={$:id=>elements[id],view:{bounds:()=>bounds},worldRevision:2,seed:'9007199254740993',dimension:'twilight',language:'zh',biomeExportQuery,
    chosenExportBounds:()=>({...bounds}),exportJob:new ExportJob(),
    request:async(action,q)=>{assert.equal(action,'sampleBiomes');sent=q;return new Uint16Array(q.width*q.height);},
    biomeByIndex:()=>({key:'twilightforest:forest'}),toast(){},download:(name,text)=>{exported=JSON.parse(text);}};
  vm.createContext(state);vm.runInContext(section('$("export-biomes").onclick','$("screenshot").onclick'),state);
  await elements['export-biomes'].onclick();
  assert.equal(sent.x,0);assert.equal(sent.z,-520);assert.equal(sent.step,4);
  assert.deepEqual(exported.requestedBounds,bounds);assert.equal(exported.x,sent.x);assert.equal(exported.z,sent.z);
  assert.equal(exported.indices.length,exported.width*exported.height);assert.equal(elements['export-biomes'].disabled,false);
});

test('PNG waits for the current viewport marker batches, then allows a completed boundary map',()=>{
  const elements={screenshot:{},progress:{hidden:false}},bounds={minX:29999000,minZ:0,maxX:30000000,maxZ:512};
  let saved=0,warnings=0;
  const state={$:id=>elements[id],loadedBounds:bounds,language:'zh',seed:'0',dimension:'overworld',view:{bounds:()=>bounds,markerMode:'ORES',showStructures:false,isFullyLoaded:()=>true,draw(){},canvas:{toBlob:fn=>fn('png')}},toast:()=>warnings++,download:()=>saved++};
  vm.createContext(state);vm.runInContext(section('$("screenshot").onclick','const originalColors'),state);
  elements.screenshot.onclick();assert.equal(saved,0);assert.equal(warnings,1);
  elements.progress.hidden=true;state.loadedBounds={...bounds,minX:29998000};elements.screenshot.onclick();assert.equal(saved,0);
  state.loadedBounds=bounds;elements.screenshot.onclick();assert.equal(saved,1);
});
