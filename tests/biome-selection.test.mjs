import test from 'node:test';
import assert from 'node:assert/strict';
import {BiomeSelection,biomeRgb,dimensionBiomes} from '../dist/biome-selection.js';
import {gpuPalette} from '../dist/gpu-biome-renderer.js';
import {mapHarness} from './helpers/map-view.mjs';
import {biomeRegistry} from '../dist/engine/catalog.js';
import {readPreferences,writePreferences} from '../dist/preferences.js';

test('Amidst selection defaults, toggles and all/none apply to newly encountered keys too',()=>{
  const s=new BiomeSelection(),a={key:'a:plains',color:'#123456'};
  assert.equal(s.isSelected(a.key),false);assert.equal(biomeRgb(a,s),0x123456);
  s.enabled=true;assert.equal(biomeRgb(a,s),0x050608);
  s.toggle(a.key);assert.equal(biomeRgb(a,s),0x123456);
  assert.equal(s.isSelected('b:plains'),false,'namespaces cannot collide');
  s.selectAll(true);assert.equal(s.isSelected('new:biome'),true);
  s.toggle(a.key);assert.equal(biomeRgb(a,s),0x050608);
  s.enabled=false;assert.equal(biomeRgb(a,s),0x123456);
  const restored=new BiomeSelection(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.isSelected(a.key),false);assert.equal(restored.isSelected('new:biome'),true);
  restored.selectAll(false);assert.equal(restored.isSelected('new:biome'),false);
});

test('CPU cached tiles and GPU palettes dim identically and restore custom colors without resampling',t=>{
  const request=t.mock.fn(async()=>null);
  const {map}=mapHarness(t,{width:128,height:128,request});
  map.restorePosition({x:64,z:64,level:-16});
  const biome=biomeRegistry.get('amidst:end_void');
  const originalColor=biome.color;

  let pixel,writes=0;
  const context={
    createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),
    putImageData(image){pixel=[...image.data.subarray(0,4)];writes++;},
  };
  const image={width:128,height:128,getContext:()=>context};
  const data=new Uint16Array(128*128).fill(biome.index);
  map.tiles.set('1:0:0',{tx:0,tz:0,step:1,query:{x:0,z:0,step:1,width:128,height:128},data,image});
  const paint=()=>{
    map.ensureTiles();
    map.drawBiomes({drawImage:source=>assert.equal(source,image)});
  };
  const assertColor=expected=>{
    paint();
    assert.deepEqual(pixel,expected);
    const gpu=gpuPalette(map.displayBiomes.indices,map.biomeSelection);
    assert.deepEqual([...gpu.subarray(biome.index*4,biome.index*4+4)],expected);
    return gpu;
  };

  map.setBiomeColors({[biome.key]:'#80c020'});
  assert.equal(biomeRegistry.at(biome.index).color,originalColor);
  assert.equal(map.displayBiomes.at(biome.index),map.displayBiomes.get(biome.key));
  map.biomeSelection.enabled=true;
  const dimmed=assertColor([16,18,12,255]);
  assert.deepEqual([...dimmed.subarray(65535*4)],[9,9,9,255]);
  paint();
  assert.equal(writes,1);
  map.biomeSelection.toggle(biome.key);
  map.recolorTiles();
  assertColor([128,192,32,255]);
  map.setBiomeColors({[biome.key]:'#ffffff'});
  assertColor([255,255,255,255]);
  map.biomeSelection.toggle(biome.key);
  map.recolorTiles();
  assertColor([34,34,34,255]);
  map.biomeSelection.enabled=false;
  map.recolorTiles();
  assertColor([255,255,255,255]);
  map.setBiomeColors({});
  assertColor([23,19,31,255]);
  assert.equal(biomeRegistry.get(biome.key).color,originalColor);
  assert.equal(map.tiles.get('1:0:0').data,data);
  assert.ok(data.every(id=>id===biome.index));
  assert.equal(request.mock.callCount(),0);
});

test('dimension lists use scoped palettes and captured uniform biomes instead of obsolete preview aliases',()=>{
  const entries=[{key:'a:preview',legacy:[{dimension:'moon'}]},{key:'b:actual'},{key:'c:modded'}];
  assert.deepEqual(dimensionBiomes({key:'moon',biome:'a:preview',uniformBiome:'b:actual'},entries),[entries[1]]);
  assert.deepEqual(dimensionBiomes({key:'modded',biomeKeys:['b:actual','c:modded']},entries),entries.slice(1));
  assert.deepEqual(dimensionBiomes({key:'moon'},entries),[entries[0]]);
  assert.deepEqual(dimensionBiomes({key:'unknown'},entries),[]);
});

test('biome preferences are optional for old saves and reject malformed selections',()=>{
  let data;const storage={getItem:()=>data,setItem:(_,v)=>{data=v;}};
  const p={seed:'0',dimension:'end',markerMode:'STRUCTURE',x:0,z:0,level:0,filtered:[],resourceFilter:{id:'',text:'',minimum:0,minY:0,maxY:255},flags:{showBiomes:true,showStructures:true,grid:false,inertia:true,smooth:false},config:{schemaVersion:2}};
  writePreferences(storage,'p',p);assert.ok(readPreferences(storage,'p',['end']));
  const selection=new BiomeSelection();selection.enabled=true;selection.toggle('a:plains');
  writePreferences(storage,'p',{...p,biomeSelection:selection});
  assert.equal(new BiomeSelection(readPreferences(storage,'p',['end']).biomeSelection).isSelected('a:plains'),true);
  for(const bad of [null,{enabled:'yes',defaultSelected:false,exceptions:[]},{enabled:true,defaultSelected:false,exceptions:[2]}]){
    writePreferences(storage,'p',{...p,biomeSelection:bad});assert.equal(readPreferences(storage,'p',['end']),null);
  }
});
