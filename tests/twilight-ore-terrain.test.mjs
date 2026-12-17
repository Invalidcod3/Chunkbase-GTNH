import test from 'node:test';
import assert from 'node:assert/strict';
import {twilightOreLayers} from '../dist/data/twilight-ore-heights.js';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {createTwilightOreTerrain,twilightDepthNoise} from '../dist/engine/twilight-ore-terrain.js';
import {resourceMatches} from '../dist/engine/resources.js';

const seed='-768280173594230661';
const profile={
  schemaVersion:1,orePattern:'EQUAL_SPACING',
  dimensions:[{id:7,oreChance:100,ores:twilightOreLayers.map(l=>({weight:l.weight,display:l.id}))}],
  ores:Object.fromEntries(twilightOreLayers.map(l=>[l.id,{
    id:l.id,name:l.id,materials:'',color:'#abcdef',minY:l.profileMin,maxY:l.profileMax,
  }])),
};
const query=(x,z,config={})=>({seed,dimension:'twilight',mode:'ORES',config,bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}});

test('depth noise matches native Twilight 2.7.47 at three distant signed coordinates',()=>{
  const depth=twilightDepthNoise(seed);
  for(const [x,z,value] of [[-19848,22872,13928.706851140398],[-24456,-6408,12745.961550219232],[25416,-11976,-12875.351533832045]])
    assert.equal(depth(x/4,z/4),value);
});

test('Twilight terrain protects plateaus, unknown biomes and hollow hills across tile boundaries',()=>{
  function ceiling(biome,landmark) {
    return createTwilightOreTerrain(seed,{91:biome},(_x,_z,w,h)=>new Uint8Array(w*h).fill(91),
      (x,z,w,h)=>landmark && x<=8 && x+w>8 && z<=8 && z+h>8 ? ['LARGE_HOLLOW_HILL|8|8'] : []);
  }
  const low=ceiling('twilightforest:twilight_forest',false);
  assert.ok(low(-8,-8,39)<39);
  assert.ok(low(-8,-8,28)>=28);
  for(const [biome,landmark] of [['twilightforest:highlands',false],['twilightforest:glacier',false],
    ['custom:mountain',false],['twilightforest:twilight_forest',true]])
    assert.equal(ceiling(biome,landmark)(-8,-8,39),Infinity);
});

test('calibrated Twilight ores keep NEI dimension ranges with either toggle and follow GT selection on retry',async()=>{
  const api=createProspectingProvider(profile,{twilight:7});
  const lookup=async(q,ctx)=>(await api.predictResources(q,ctx))[0];
  const terrain=createTwilightOreTerrain(seed,{91:'twilightforest:dark_forest'},
    (_x,_z,w,h)=>new Uint8Array(w*h).fill(91),()=>[]);
  const ctx={getBiomeProvider:()=>({oreTerrainSampler:()=>terrain})};
  const x=-15048,z=-5928;
  const first=await lookup(query(x,z,{oreTerrainCheck:false}),{getBiomeProvider:()=>assert.fail('disabled')});
  assert.deepEqual([first.id,first.minY,first.maxY],['ore.mix.salts',25,45]);
  assert.ok(resourceMatches(first,{minY:25,maxY:25}));
  const corrected=await lookup(query(x,z,{overworldGenerator:'rwg2-smooth'}),ctx);
  assert.deepEqual([corrected.id,corrected.heightRerolls,corrected.minY,corrected.maxY],['ore.mix.magnetite',1,20,32]);
  assert.deepEqual(await lookup(query(x,z),{getBiomeProvider:()=>null}),first);

  const issue={...query(-24,120),seed:'3310148732949477122'};
  assert.equal((await lookup(issue,{getBiomeProvider:()=>assert.fail('deep draw')})).id,'ore.mix.tfgalena');
  const custom=structuredClone(profile);custom.dimensions[0].ores[0].weight++;
  const customApi=createProspectingProvider(custom,{twilight:7});
  const [uncalibrated]=await customApi.predictResources(query(x,z),{getBiomeProvider:()=>assert.fail('custom ore profile')});
  assert.equal(uncalibrated.configuredHeight,undefined);
});
