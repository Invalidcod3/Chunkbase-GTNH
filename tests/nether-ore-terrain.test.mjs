import test from 'node:test';
import assert from 'node:assert/strict';
import {createNetherOreTerrain} from '../dist/engine/nether-ore-terrain.js';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {netherOreLayers} from '../dist/data/nether-ore-heights.js';

const seed='-768280173594230661';
test('base rock, lava and air match columns captured from GTNH 2.9.2 ChunkProviderBOPHell',()=>{
  const {density}=createNetherOreTerrain(seed);
  const lerp=(a,b,t)=>a+(b-a)*t;
  for(const [x,z,encoded] of [[-19856,22864,'R62A6R9A7R44'],[-24459,-6407,'R22L10A73R22A1'],[25423,-11969,'R31L1A14R8A3R71']]){
    const expected=Array.from(encoded.matchAll(/([RAL])(\d+)/g),m=>m[1].repeat(Number(m[2]))).join('');
    const qx=Math.floor(x/4),qz=Math.floor(z/4),fx=x/4-qx,fz=z/4-qz;
    const plane=y=>lerp(lerp(density(qx,qz,y),density(qx+1,qz,y),fx),lerp(density(qx,qz+1,y),density(qx+1,qz+1,y),fx),fz);
    let actual='';
    for(let y=0;y<128;y++){
      const qy=Math.floor(y/8);
      actual+=lerp(plane(qy),plane(qy+1),(y%8)/8)>0?'R':y<32?'L':'A';
    }
    assert.equal(actual,expected);
  }
});

test('only the intersection of an ore band with Y 0–127 can contain Nether rock', () => {
  const {canHostOre} = createNetherOreTerrain('0');
  assert.equal(canHostOre(8, 8, 128), true);
  assert.equal(canHostOre(8, 8, 129), false);
  assert.equal(canHostOre(8, 8, -9), false);
});

test('BOP surface materials change the native nine-block host probe at observed Nether sites',()=>{
  // The first column held four flesh blocks, three netherrack and two lava.
  // The second held four ash, three netherrack and two air.
  for(const [seed,x,z,y,biome] of [
    ['2026120203141592653',-7481,-29911,15,'Visceral Heap'],
    ['3310148732949477122',-6537,7097,74,'Phantasmagoric Inferno'],
  ]) {
    const terrain=createNetherOreTerrain(seed);
    assert.equal(terrain.rockCount(x,z,y,y+8),7);
    assert.equal(terrain.hasHostColumn(x,z,y,biome),false);
    assert.equal(terrain.hasHostColumn(x,z,y,undefined),true);
    assert.equal(terrain.hasHostColumn(x,z,y,'Hell'),true);
  }
});

test('Nether rerolls keep the selection stream, toggle and seed isolated from other worlds',async()=>{
  const profile={schemaVersion:1,orePattern:'EQUAL_SPACING',
    dimensions:[{id:-1,oreChance:100,ores:netherOreLayers.map(l=>({weight:l.weight,display:l.id}))}],
    ores:Object.fromEntries(netherOreLayers.map(l=>[l.id,{id:l.id,name:l.id,materials:'',color:'#abcdef',
      minY:Math.max(0,l.minY-6),maxY:l.maxY-6}])),
  };
  const q=(seed,x,z,config={})=>({seed,config,dimension:'nether',mode:'ORES',bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}});
  const provider=createProspectingProvider(profile,{nether:-1});
  // Frozen holdout predictions. The second site favoured tetrahedrite in two of three worlds.
  const holdout='2026120203141592653';
  for(const [x,z,id] of [[25224,-6360,'ore.mix.sulfur'],[-15192,-18744,'ore.mix.copper']]) {
    const [marker]=await provider.predictResources(q(holdout,x,z));
    assert.equal(marker.id,id);
  }
  const [a]=await provider.predictResources(q(seed,8280,-20712,{oreTerrainCheck:false}));
  // The native trace reports placement bases 28 and 12 for these two draws.
  assert.deepEqual([a.id,a.minY,a.maxY,a.candidateMinY,a.candidateMaxY],['ore.mix.copper',5,60,27,35]);
  const [b]=await provider.predictResources(q(seed,8280,-20712,{overworldGenerator:'rwg2-smooth'}));
  assert.deepEqual([b.id,b.heightRerolls,b.minY,b.maxY,b.candidateMinY,b.candidateMaxY],
    ['ore.mix.beryllium',1,5,30,11,19]);
  const [c]=await provider.predictResources(q('3310148732949477122',-8328,7896));
  assert.equal(c.id,'ore.mix.beryllium');
  assert.deepEqual(await provider.predictResources(q(seed,8280,-20712)),[b]);
  // A changed display height invalidates calibration without changing the ore draw.
  profile.ores['ore.mix.sulfur'].maxY++;
  const changed = createProspectingProvider(profile,{nether:-1});
  const reasons = [], context = {onTerrainFallback: reason => reasons.push(reason)};
  const [custom] = await changed.predictResources(q(seed,8280,-20712),context);
  assert.deepEqual(custom,{...profile.ores[a.id],kind:'ORE_VEIN',source:'PREDICTED',size:16,x:a.x,z:a.z});
  await changed.predictResources(q(seed,8280,-20712,{oreTerrainCheck:false}),context);
  assert.deepEqual(reasons,['ore-table']);
});
