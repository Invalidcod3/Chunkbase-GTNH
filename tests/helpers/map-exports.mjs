import assert from 'node:assert/strict';
import {bindMapExports} from '../../dist/map-exports.js';

export function exportFixture({bounds, request=assert.fail, mode='STRUCTURE', seed='0', dimension='overworld'}) {
  const elements = new Map(), messages = [], downloads = [];
  const $ = id => {
    if (!elements.has(id)) elements.set(id, {addEventListener(type, handler) { this['on'+type] = handler; }});
    return elements.get(id);
  };
  $('export-range-mode').value = 'view';
  $('export-limit').value = '100';
  $('waypoint-y').value = '64';
  $('export-fluid-chunks').value = 'best';
  $('progress').hidden = true;
  const world = {seed, dimension, worldRevision:1, config:{dimensionIds:{overworld:0,twilight:7}}};
  const view = {bounds:()=>bounds, markerMode:mode, filtered:new Set(), resourceFilter:{}, showStructures:true};
  const viewportScan = {loadedBounds:bounds};
  const job = bindMapExports({
    $, view, viewportScan, getWorld:()=>world, getLanguage:()=>'zh', request,
    toast:message=>messages.push(message), save:(name,content,type)=>downloads.push({name,content,type}),
  });
  return {$, job, view, world, viewportScan, downloads, messages};
}
