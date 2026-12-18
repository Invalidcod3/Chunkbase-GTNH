import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderMapProgress} from '../dist/map-progress.js';
import {readInstallationSettings} from '../dist/preferences.js';

const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');

test('only legacy deployments may omit environment settings, and a failed request never supplies defaults',async t=>{
  const build={schemaVersion:1,type:'calibrated-static',environmentId:'fixture'};
  const environment={schemaVersion:2,modStructures:{lootGamesEnabled:true}};
  const responses=new Map();
  t.mock.method(globalThis,'fetch',async url=>{
    const value=responses.get(url.pathname.split('/').pop());
    if(value instanceof Error)throw value;
    return value instanceof Response ? value : Response.json(value);
  });
  function read(info,data) {
    responses.set('build-info.json',info);
    responses.set('environment.json',data);
    return readInstallationSettings();
  }
  const missing=()=>new Response(null,{status:404});
  assert.deepEqual(await read(build,environment),{build,environment});
  assert.deepEqual(await read(missing(),missing()),{build:undefined,environment:undefined});
  assert.deepEqual(await read(missing(),environment),{build:undefined,environment});
  for(const info of [build,{...build,type:'private-calibrated'},{schemaVersion:1,type:'native-static'}])
    assert.deepEqual(await read(info,missing()),{error:'unavailable'});
  for(const bad of [new Response(null,{status:503}),new TypeError('network')])
    assert.deepEqual(await read(build,bad),{error:'unavailable'});
  assert.deepEqual(await read(new Response(null,{status:502}),environment),{error:'unavailable'});
  assert.deepEqual(await read({},environment),{error:'invalid'});
  assert.deepEqual(await read(build,new Response('{')),{error:'invalid'});
  assert.deepEqual(await read(build,{...environment,dimensionIds:{not_yet_installed:'abc'}}),{error:'invalid'});
  assert.deepEqual(await read({...build,environmentId:'c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510'},
    {schemaVersion:2}),{error:'invalid'});
  assert.deepEqual(await read({...build,environmentId:'c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510'},
    environment),{error:'invalid'});
  const profile='f0b0327e3bb4f869ea11a8d0d2b46c4001bdaf7e121b7879dc153d5658dd3c02';
  const full=JSON.parse(await readFile(new URL('../dist/environment.json',import.meta.url)));
  for(const stock of [{...build,viewProfileId:profile},{...build,type:'private-calibrated',viewProfileId:profile},
    {...build,type:'private-calibrated',environmentId:'3b35e9964f3df86dfbb7bf5068e85a40f13485ce485d0155523bc3b6ffef9bb9'}]){
    assert.deepEqual(await read(stock,{schemaVersion:2}),{error:'invalid'});
    assert.deepEqual(await read(stock,environment),{error:'invalid'});
    assert.deepEqual(await read(stock,full),{build:stock,environment:full});
  }
  for(const viewProfileId of [null,[profile],'','wrong'])
    assert.deepEqual(await read({...build,viewProfileId},environment),{error:'invalid'});
  const custom={...build,viewProfileId:'a'.repeat(64)};
  assert.deepEqual(await read(custom,environment),{build:custom,environment});
});

test('installation deadline includes an interrupted response body and retry starts a fresh request',async t=>{
  let delayed=true,stale;
  t.mock.method(globalThis,'fetch',async (url,{signal})=>{
    if(url.pathname.endsWith('build-info.json'))return Response.json({schemaVersion:1,type:'native-static'});
    if(!delayed)return Response.json({schemaVersion:2});
    stale=signal;
    return {ok:true,json:()=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))};
  });
  assert.deepEqual(await readInstallationSettings({timeoutMs:15}),{error:'timeout'});
  assert.equal(stale.aborted,true);
  delayed=false;
  assert.equal((await readInstallationSettings()).environment.schemaVersion,2);
});

test('the map has a visible loading message and a reload link before scripts start', () => {
  const panel = html.match(/<div id="map-loading"[^>]*>/)?.[0];
  assert.ok(panel);
  assert.match(panel, /role="status"/);
  assert.doesNotMatch(panel, /\bhidden\b/);
  assert.match(html, /<a href="" data-i18n="reloadMap">/);
});

function setup() {
  const panel = {hidden:false, failed:false, toggleAttribute(name, value) {
    assert.equal(name, 'data-failed');
    this.failed = value;
  }};
  const state = {
    startupLoading:panel, preferencesReady:false, registryFailed:false,
    view:{showBiomes:true}, language:'zh', $:()=>({}),
  };
  return {state, panel, report: (changes = {}) =>
    renderMapProgress({total:4, remaining:4, previews:0, ...changes}, state)};
}

test('only coverage for the restored world dismisses the initial message, including direct tiles', () => {
  for (const covered of [{previews:1}, {remaining:3}]) {
    const {state, panel, report} = setup();
    report(covered);
    assert.equal(panel.hidden, false);
    state.preferencesReady = true;
    report({total:0, remaining:0});
    report();
    assert.equal(panel.hidden, false);
    report(covered);
    assert.equal(panel.hidden, true);
    report();
    assert.equal(panel.hidden, true);
  }
});

test('startup failures replace the spinner and recovery can finish normally', () => {
  const {state, panel, report} = setup();
  state.preferencesReady = true;
  state.registryFailed = true;
  report({remaining:0});
  assert.equal(panel.hidden, false);
  assert.equal(panel.failed, true);
  state.registryFailed = false;
  report({failed:1});
  assert.equal(panel.failed, true);
  report();
  assert.equal(panel.failed, false);
  report({previews:1});
  assert.equal(panel.hidden, true);
});

test('registry retry remains available when native tiles finish and no marker query failed', () => {
  const {state,report} = setup(), retry = {};
  state.$ = id => id === 'retry-map' ? retry : {};
  state.preferencesReady = true;
  state.registryFailed = true;
  report({remaining:0});
  assert.equal(retry.hidden,false);
  state.registryFailed = false;
  report({remaining:0});
  assert.equal(retry.hidden,true);
});

test('a frozen, disabled or unavailable terrain layer does not keep showing a loading message', () => {
  for (const view of [{frozen:true}, {showBiomes:false}, {backgroundColor:'#737b83'}]) {
    const {state, panel, report} = setup();
    Object.assign(state.view, view);
    state.preferencesReady = true;
    report({total:0, remaining:0});
    assert.equal(panel.hidden, true);
  }
});

test('hiding structures hides their error while tile and resource errors retain their retry action', () => {
  const {state,report} = setup();
  const retry = {}, error = {};
  state.$ = id => id === 'retry-map' ? retry : id === 'marker-error' ? error : {};
  Object.assign(state.view,{markerMode:'STRUCTURE',showStructures:false,markerError:'Structure scan failed'});
  report({remaining:0});
  assert.equal(error.hidden,true);
  assert.equal(retry.hidden,true);
  report({failed:1});
  assert.equal(retry.hidden,false);
  Object.assign(state.view,{markerMode:'ORES',markerError:'Ore scan failed'});
  report({remaining:0});
  assert.equal(error.hidden,false);
  assert.equal(error.textContent,'Ore scan failed');
  assert.equal(retry.hidden,false);
});
