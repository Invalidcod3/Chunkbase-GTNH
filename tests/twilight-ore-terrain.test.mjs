import test from 'node:test';
import assert from 'node:assert/strict';
import {twilightOreLayers} from '../dist/data/twilight-ore-heights.js';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {verifyOreOrders} from '../dist/engine/ore-verification.js';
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

test('deadrock checks full-resolution first chunk centres with the installed biome IDs',()=>{
  const palette={510:'twilightforest:highlands',511:'twilightforest:highlands_center',512:'twilightforest:thornlands'};
  let id=510,nearby=false,full=0;
  const terrain=createTwilightOreTerrain(seed,palette,(x,z,w,h,quarter)=>{
    const field=new Uint16Array(w*h).fill(510);
    if(quarter) {
      assert.deepEqual([x,z,w,h],[-15,21,18,18]);
      if(nearby)field[field.length-1]=512;
      return field;
    }
    full++;
    assert.deepEqual([x,z,w,h],[-56,88,68,68]);
    field[64*w+64]=id;
    field[1]=511; // Off-centre deadrock alone must not add a candidate.
    return field;
  },()=>[]);
  assert.equal(terrain.hasDeadrock(-24,120),false);
  assert.equal(full,0);
  nearby=true;
  assert.equal(terrain.hasDeadrock(-24,120),false);
  for(id of [511,512])assert.equal(terrain.hasDeadrock(-24,120),true);
  assert.equal(full,3);
});

function estimate({height,deadrock=false,intersect=false,ids=['first','second']}) {
  const x=-24,z=120,q=query(x,z);
  const biome={oreTerrainSampler:()=>({
    column:typeof height==='function'?height:()=>height,
    hasDeadrock:()=>deadrock,
  })};
  return verifyOreOrders({q,seed,x,z,biome,yieldTask:async()=>{},candidate:i=>({
    west:intersect?x-64:x+96,east:x+128,north:z-64,south:z+64,base:22-i*5,
    marker:{kind:'ORE_VEIN',x,z,id:ids[i]??ids.at(-1)},
  })});
}

test('topsoil retries only disjoint five-to-seven block columns and preserves the initial rank',async()=>{
  for(const height of [26,27,28]) {
    const r=await estimate({height});
    assert.deepEqual(r.options.map(m=>m.id),['first','second']);
    assert.equal(r.supplementalCount,1);
    assert.equal(r.supplementalSource,'soil');
  }
  for(const args of [{height:29},{height:Infinity},{height:26,intersect:true},{height:26,ids:['first']}]) {
    const r=await estimate(args);
    assert.deepEqual(r.options.map(m=>m.id),['first']);
    assert.equal(r.supplementalCount,undefined);
  }
});

test('deadrock adds a single empty outcome without removing ore or displacing earlier candidates',async()=>{
  const both=await estimate({height:27,deadrock:true});
  assert.deepEqual(both.options.map(m=>m?.id),['first',undefined,'second']);
  assert.equal(both.options[1],null);
  assert.equal(both.supplementalCount,2);
  assert.equal(both.supplementalSource,'deadrockAndSoil');
  const rock=await estimate({height:Infinity,deadrock:true});
  assert.deepEqual(rock.options.map(m=>m?.id),['first',undefined]);
  assert.equal(rock.supplementalSource,'deadrock');
  const empty=await estimate({height:-Infinity,deadrock:true});
  assert.deepEqual(empty,{basis:'terrain',options:[null]});
  const full=await estimate({height:x=>26-5*((x+57)/16),deadrock:true,ids:['a','b','c','d','e','f']});
  assert.deepEqual(full.options.map(m=>m.id),['a','b','c','d','e']);
  assert.equal(full.supplementalCount,undefined);
});

test('GTNH 2.9.2 Twilight observations supplement the point list without changing the map draw',async()=>{
  const api=createProspectingProvider(profile,{twilight:7});
  const world='6841915036370214971';
  // The 25 chunk centres for each of these two observed points share one biome.
  // Reconstruct the terrain with a uniform biome fixture and real depth noise.
  for(const [x,z,key,first,extra,source] of [
    // First chunk (+2,+1): nine deadrock blocks on the first probe, all eight draws rejected.
    [37608,-43752,'highlands_center','ore.mix.coal',null,'deadrock'],
    // First chunk (-2,+1): salts at Y28 failed, sapphire at Y17 had eight host blocks.
    [30840,18072,'firefly_forest','ore.mix.salts','ore.mix.sapphire','soil'],
  ]) {
    const q={...query(x,z),seed:world};
    let full=0;
    const sampler=createTwilightOreTerrain(world,{310:'twilightforest:'+key},(_x,_z,w,h,quarter)=>{
      if(!quarter)full++;
      return new Uint16Array(w*h).fill(310);
    },()=>[]);
    const ctx={getBiomeProvider:()=>({oreTerrainSampler:()=>sampler})};
    const before=await api.predictResources(q,ctx);
    assert.deepEqual(before.map(m=>m.id),[first]);
    assert.equal(full,0);
    const r=await api.verifyOrePoint(q,ctx);
    assert.deepEqual(r.options.map(m=>m?.id??null),[first,extra]);
    assert.equal(r.supplementalSource,source);
    assert.equal(full,source==='deadrock'?1:0);
    assert.deepEqual(await api.predictResources(q,ctx),before);
  }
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
