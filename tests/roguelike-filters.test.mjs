import test from 'node:test';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {roguelikeTypes,markerTypeKey} from '../dist/engine/catalog.js';
import {restoreStructureFilters,structureFilterCounts} from '../dist/structure-filters.js';
import {mapHarness} from './helpers/map-view.mjs';
import {exportFixture} from './helpers/map-exports.mjs';

const marker=(subtype,x=0)=>({kind:'ROGUELIKE_DUNGEON',subtype,x,z:0});

test('Roguelike entrance order and assets match the desktop enum',async()=>{
  // Snapshot of GtnhRoguelikeDungeonType; source ZIP tests need no sibling checkout.
  const entries=[
    ['DESERT','Desert','Pyramid entrance','desert'],
    ['FOREST','Forest','House entrance','woodland_mansion'],
    ['ICE','Ice','Bunker entrance','igloo'],
    ['JUNGLE','Jungle','Jungle entrance','jungle'],
    ['MESA','Mesa','Etho entrance','desert'],
    ['MOUNTAIN','Mountain','Eniko entrance','stronghold'],
    ['PLAINS','Plains','Rogue tower entrance','village'],
    ['SWAMP','Swamp','Witch-house entrance','witch'],
  ];
  assert.deepEqual(roguelikeTypes.map(t=>[t.subtype,t.en,t.entranceEn,t.icon]),entries);
  for(const type of roguelikeTypes)assert.ok((await stat(new URL(`../dist/assets/${type.icon}.png`,import.meta.url))).size>0);
});

test('counts split entrances and retain zero-count options in desktop order',()=>{
  const counts=structureFilterCounts([{kind:'VILLAGE'},marker('SWAMP'),marker('DESERT'),marker('SWAMP')]);
  assert.deepEqual([...counts.keys()],['VILLAGE',...roguelikeTypes.map(t=>t.key)]);
  assert.equal(counts.get('ROGUELIKE_DUNGEON_SWAMP'),2);
  assert.equal(counts.get('ROGUELIKE_DUNGEON_DESERT'),1);
  assert.equal(counts.get('ROGUELIKE_DUNGEON_FOREST'),0);
  assert.equal(structureFilterCounts([],['ROGUELIKE_DUNGEON']).size,8);
  assert.equal(structureFilterCounts([],[]).size,0);
  assert.equal(markerTypeKey(marker(' forest ')),'ROGUELIKE_DUNGEON_FOREST');
  assert.equal(markerTypeKey(marker('CUSTOM')),'ROGUELIKE_DUNGEON');
});

test('old hidden-category preference migrates and an entrance can be independently restored',t=>{
  const {map}=mapHarness(t);
  map.setWorld('0','overworld');
  const saved=['ROGUELIKE_DUNGEON','MINESHAFT'];
  map.filtered=restoreStructureFilters(saved);
  assert.deepEqual(saved,['ROGUELIKE_DUNGEON','MINESHAFT']);
  map.markers=[marker('DESERT'),marker('FOREST'),{kind:'VILLAGE'},{kind:'MINESHAFT'}];
  assert.deepEqual(map.visibleMarkers(),[{kind:'VILLAGE'}]);
  map.filtered.delete('ROGUELIKE_DUNGEON_FOREST');
  assert.deepEqual(map.visibleMarkers(),[marker('FOREST'),{kind:'VILLAGE'}]);
  assert.deepEqual(restoreStructureFilters([...map.filtered]),map.filtered);
});

test('export filtering applies entrance selection before its result limit',async()=>{
  const pending=Promise.withResolvers();
  const {view,$,downloads}=exportFixture({
    bounds:{minX:0,minZ:0,maxX:16,maxZ:16},
    request:()=>pending.promise,
  });
  view.filtered.add('ROGUELIKE_DUNGEON_DESERT');
  $('export-limit').value='1';
  const exporting=$('export-json').onclick();
  view.filtered.clear();
  pending.resolve([marker('DESERT'),marker('FOREST',1),marker('SWAMP',2)]);
  await exporting;
  assert.equal(downloads.length,1);
  const result=JSON.parse(downloads[0].content);
  assert.deepEqual(result.structures,[marker('FOREST',1)]);
  assert.equal(result.truncated,true);
});
