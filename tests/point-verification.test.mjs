import test from 'node:test';
import assert from 'node:assert/strict';
import {rankPointOutcomes,verifyMapPoint} from '../dist/engine/point-verification.js';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {netherOreLayers} from '../dist/data/nether-ore-heights.js';
import {twilightOreLayers} from '../dist/data/twilight-ore-heights.js';
import {oreHeightLayers} from '../dist/data/overworld-ore-heights.js';

function resourceProvider(dimension,id,layers) {
  const ores=Object.fromEntries(layers.map(l=>[l.id,{id:l.id,name:l.id,materials:'',color:'#abcdef',
    minY:l.profileMin??Math.max(0,l.minY-6),maxY:l.profileMax??l.maxY-6}]));
  return createProspectingProvider({schemaVersion:1,orePattern:'EQUAL_SPACING',ores,
    dimensions:[{id,oreChance:100,ores:layers.map(l=>({weight:l.weight,display:l.id}))}]},{[dimension]:id});
}
const pointQuery=(dimension,seed,x,z)=>({dimension,seed,mode:'ORES',bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}});

test('rank distinct outcomes by frequency before limiting to five, retaining no-generation and different positions',()=>{
  const p=x=>({kind:'STRONGHOLD',x,z:4});
  const result=rankPointOutcomes([p(1),p(2),p(3),p(4),p(5),p(6),null,null,p(5),p(5),p(6)]);
  assert.deepEqual(result,[p(5),p(6),null,p(1),p(2)]);
});
test('Twilight fixed terrain retains two confirmed outcomes, without turning an unresolved trial into no-generation',async()=>{
  const p=resourceProvider('twilight',7,twilightOreLayers),q=pointQuery('twilight','3310148732949477122',-24,120);
  const r=await p.verifyOrePoint(q,{getBiomeProvider:()=>({defaultOreMap:true})});
  assert.equal(r.basis,'observedPartial');
  assert.deepEqual(r.options.map(m=>[m.id,m.x,m.z]),[['ore.mix.tfgalena',-24,120],['ore.mix.olivine',-24,120]]);
  assert.equal(await p.verifyOrePoint(q,{getBiomeProvider:()=>({defaultOreMap:false})}),undefined);
});
test('a confirmed no-generation outcome and a generated ore are ranked together',async()=>{
  const p=resourceProvider('overworld',0,oreHeightLayers);
  const result=await p.verifyOrePoint(pointQuery('overworld','3310148732949477122',1080,-1128));
  assert.equal(result.basis,'observed');
  assert.deepEqual(result.options.map(m=>m?.id??null),['ore.mix.gold',null]);
});
test('the second Nether seed ranks the observed sulfur above the area prediction using first-chunk terrain',async()=>{
  const p=resourceProvider('nether',-1,netherOreLayers),q=pointQuery('nether','-768280173594230661',14088,23208);
  const [marker]=await p.predictResources(q);
  assert.equal(marker.id,'ore.mix.tetrahedrite');
  const outcome=await p.verifyOrePoint(q);
  assert.equal(outcome.basis,'terrain');
  assert.deepEqual(outcome.options.map(m=>m.id),['ore.mix.sulfur','ore.mix.tetrahedrite']);
  await assert.rejects(p.verifyOrePoint(q,{signal:AbortSignal.abort()}),/CANCELLED/);
});
test('structure verification only attributes shifted dungeons to the same population chunk',async()=>{
  const marker={kind:'VANILLA_SPAWNER_DUNGEON',subtype:'34',x:-8,z:-1};
  const shifted={...marker,subtype:'23',x:5,z:6},other={...marker,x:8,z:-1};
  const q={dimension:'overworld',seed:'3'};
  const result=await verifyMapPoint(async (action,query)=>{
    assert.equal(query.structureGroup,'dungeons');
    assert.deepEqual(query.bounds,{minX:-8,minZ:-8,maxX:8,maxZ:8});
    return [other,shifted];
  },q,marker,'STRUCTURE');
  assert.deepEqual(result.options,[shifted]);
  assert.deepEqual((await verifyMapPoint(async()=>[other],q,marker,'STRUCTURE')).options,[null]);
  assert.equal(await verifyMapPoint(async()=>null,q,marker,'STRUCTURE'),null);
});
test('a saved spawn can correct a position while an unavailable surface replay stays unknown',async()=>{
  const marker={kind:'WORLD_SPAWN',x:0,z:0},q={dimension:'overworld',seed:'1'};
  const saved={...marker,x:25,z:-4,y:69,status:'RECORDED'};
  assert.deepEqual(await verifyMapPoint(async()=>saved,q,marker,'STRUCTURE'),{basis:'saved',options:[saved]});
  assert.equal(await verifyMapPoint(async()=>({status:'UNAVAILABLE'}),q,marker,'STRUCTURE'),null);
});

test('structure verification targets the displayed subtype and keeps its parent generator enabled across dimensions',async()=>{
  for(const [dimension,kind,subtype,key] of [
    ['overworld','LOOTGAMES_DUNGEON','RWG2_RIVER_CHAMBER','RWG2_RIVER_CHAMBER_GAME'],
    ['twilight','TWILIGHT_FEATURE','LICH_TOWER','TWILIGHT_LICH_TOWER'],
    ['nether','NETHER_FORTRESS','','NETHER_FORTRESS'],['mars','MARS_DUNGEON','','MARS_DUNGEON'],
    ['end','HEE_BIOME_ISLAND','INFESTED_FOREST','HEE_BIOME_ISLAND'],
    ['asteroids','HOLLOW_ASTEROID','','HOLLOW_ASTEROID'],
  ]) {
    const pin={kind,subtype,x:-8,z:24},other={...pin,subtype:'OTHER'};
    const ask=async(_action,q)=>{
      assert.deepEqual(q.verifyStructure,{kind,subtype});
      assert.ok(!q.excludedKinds.includes(key) && !q.excludedKinds.includes(kind));
      assert.ok(q.excludedKinds.includes('WORLD_SPAWN'));
      return [other,pin];
    };
    assert.deepEqual((await verifyMapPoint(ask,{dimension,seed:'2'},pin,'STRUCTURE')).options,[pin]);
    assert.deepEqual((await verifyMapPoint(async()=>[other],{dimension,seed:'2'},pin,'STRUCTURE')).options,[null]);
  }
});
