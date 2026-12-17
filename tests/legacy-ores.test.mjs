import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {oreHeightLayers} from '../dist/data/overworld-ore-heights.js';
import {netherOreLayers} from '../dist/data/nether-ore-heights.js';
import {twilightOreLayers} from '../dist/data/twilight-ore-heights.js';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {validateResources} from '../dist/engine/resources.js';
import {createAsteroidProvider,asteroidKinds} from '../dist/engine/asteroids.js';
import {supportsOreTerrain} from '../dist/engine/overworld.js';

const ids={overworld:0,nether:-1,twilight:7,end:1};
const seed='3310148732949477122';
const alpha={overworldGenerator:'rwg-alpha'},smooth={overworldGenerator:'rwg2-smooth',oreTerrainCheck:false};
const bounds={minX:-2048,minZ:-2048,maxX:2048,maxZ:2048};
const query=(dimension,config=alpha)=>({dimension,seed,mode:'ORES',config,bounds});
const display=id=>({id,name:id,color:'#112233',minY:0,maxY:255});
const mixes={naquadah:30,gold:160,cassiterite:50,tetrahedrite:70,copper:80,nickel:40,platinum:5,
  molybdenum:5,tungstate:10,manganese:20,olivine:60,lapis:40,beryllium:30};
const veins=Object.entries(mixes).map(([name,weight])=>({weight,display:display('asteroid.vein:ore.mix.'+name)}));
const config={enabled:true,probability:4,minY:50,maxY:100,minRadius:5,maxRadius:15};
const end={heeEnabled:true,chaosEnabled:true,chaosSeparation:10000,chaosRadius:200};
const asteroidProfile={schemaVersion:1,algorithm:'galacticgreg-asteroid-resources',end,
  dimensions:[{id:1,routing:'end',config,materials:[{veins,small:[]}]}]};
const structureProfile={schemaVersion:1,algorithm:'galacticgreg-current',...config,...end,
  materials:[veins.map(e=>({name:e.display.id.slice('asteroid.vein:'.length),weight:e.weight}))]};
const profile={schemaVersion:1,orePattern:'EQUAL_SPACING',ores:{},dimensions:[{id:1}]};
for(const [id,layers] of [[0,oreHeightLayers],[-1,netherOreLayers],[7,twilightOreLayers]]) {
  const ores=layers.map(layer=>{
    const key=id+':'+layer.id;
    profile.ores[key]=display(layer.id);
    return {weight:layer.weight,display:key,generation:layer};
  });
  profile.dimensions.push({id,ores:ores.reverse(),oreChance:100});
}
const resources=createProspectingProvider(profile,ids,{asteroidProfile,now:()=>0});
const hash=rows=>createHash('sha256').update(rows.join('\n')+'\n').digest('hex');

// JVM GT5U 5.09.51.482. First dimension-eligible mix, before block placement.
// Reference rows are in chunk Z/X order, independent of the browser pack's order.
test('Alpha reproduces the 2.8.4 global rolls and never replays 2.9 terrain retries',async()=>{
  for(const [dimension,digest] of [
    ['overworld','24f299700be72f2c0019f6c078c638448173bfcb13e5c40e96c157b0c072132b'],
    ['nether','1c983a00dab414fd254db4afdbbdfee7ec7a6289d28aeeec0dfabbe8603ed8f6'],
    ['twilight','14476d268aeae752c030ac938bc39e69db93b1b56995bc8f4491566ea7602132'],
  ]) {
    const q=query(dimension);
    const values=validateResources(await resources.predictResources(q,{getBiomeProvider:()=>assert.fail('terrain')}),'ORES');
    assert.equal(values.length,7396);
    assert.equal(hash(values.map(v=>[v.id,v.x,v.z].join(' '))),digest);
    assert.ok(values.every(v=>v.configuredHeight && !v.heightRerolls && v.certainty==='POSSIBLE'));
    assert.equal(supportsOreTerrain(dimension,alpha),false);
    assert.equal(await resources.verifyOrePoint({...q,bounds:{minX:24,minZ:24,maxX:25,maxZ:25}}),undefined);
    if (dimension==='twilight') {
      const coal=values.find(v=>v.id==='ore.mix.coal');
      assert.deepEqual([coal.minY,coal.maxY],[30,80]);
    }
  }
});

test('Alpha End ore and structure layers agree with JVM rolls, including Java int overflow and 2.9 round trips',async()=>{
  const structures=createAsteroidProvider(structureProfile,{resourceProfile:asteroidProfile,now:()=>0});
  const before=query('end',smooth);
  const modern=await resources.predictResources(before);
  const prior=await structures.predictStructures(before);
  for(const [s,offset,digest] of [
    [seed,0,'47e12c8acef89a73febd9d3d0391fc16878c9c2cb4ae368368391ea03936b37d'],
    ['0',1600000,'0f3a002afc41756e2eb3df253eb39d973c8c86c9d69528c90207b3667a80044b'],
  ]) {
    const q={...query('end'),seed:s,bounds:{minX:offset-2048,maxX:offset+2048,minZ:-offset-2048,maxZ:2048-offset}};
    const rocks=validateResources(await resources.predictResources(q),'ORES');
    const name=v=>v.id.slice('asteroid.vein:'.length);
    assert.equal(hash(rocks.map(v=>[name(v),v.x,v.y,v.z,v.size].join(' '))),digest);
    assert.ok(rocks.every(v=>v.legacyAsteroid && v.certainty==='POSSIBLE' && v.minY===v.y-15 && v.maxY===v.y+13));
    const expected=rocks.filter(v=>asteroidKinds[name(v)]).map(v=>[asteroidKinds[name(v)],v.x,v.y,v.z]);
    const select=items=>items.filter(v=>v.kind.endsWith('_ASTEROID')).map(v=>[v.kind,v.x,v.y,v.z]);
    assert.equal(expected.length,6);
    assert.deepEqual(select(await structures.predictStructures(q)),expected);
    const excludedKinds=['END_NAQUADAH_ASTEROID'];
    assert.deepEqual(select(await structures.predictStructures({...q,excludedKinds})),expected.filter(([kind])=>!excludedKinds.includes(kind)));
  }
  assert.deepEqual(await resources.predictResources(before),modern);
  assert.deepEqual(await structures.predictStructures(before),prior);
});

test('explicit ore version takes precedence over terrain in both End layers and ordinary veins',async()=>{
  const structures=createAsteroidProvider(structureProfile,{resourceProfile:asteroidProfile,now:()=>0});
  for (const [config,oreGenerator] of [[alpha,'gt-2.8.4'],[smooth,'gt-2.9']]) {
    const mixed={...config,oreGenerator,overworldGenerator:config===alpha?'rwg2-smooth-291':'rwg-alpha'};
    for (const dimension of ['overworld','nether','twilight','end']) {
      const sub=c=>({...query(dimension,c),bounds:{minX:-1250,minZ:-1650,maxX:-950,maxZ:-1300}});
      assert.deepEqual(await resources.predictResources(sub(mixed)),await resources.predictResources(sub(config)));
      if(dimension==='end')
        assert.deepEqual(await structures.predictStructures(sub(mixed)),await structures.predictStructures(sub(config)));
      else assert.equal(supportsOreTerrain(dimension,mixed),oreGenerator==='gt-2.9' && dimension!=='overworld');
    }
  }
});

test('custom ore weights remain authoritative under Alpha',async()=>{
  const custom=structuredClone(profile);
  const entries=custom.dimensions.find(d=>d.id===0).ores;
  for (const entry of entries) entry.weight=entry===entries[0]?1:0;
  const api=createProspectingProvider(custom,ids);
  const values=await api.predictResources({...query('overworld'),bounds:{minX:-128,minZ:-128,maxX:128,maxZ:128}});
  assert.ok(values.length && values.every(v=>v.id===entries[0].generation.id));
});
