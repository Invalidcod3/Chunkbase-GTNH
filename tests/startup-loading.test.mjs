import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderMapProgress} from '../dist/map-progress.js';

const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');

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
