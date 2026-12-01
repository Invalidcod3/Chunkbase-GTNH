import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rogueGround,terrainReader,villageSurface,wildNodeHeight,altarSurfaceSupported,eldritchAltarHeight,puzzleMasterHeight,meteoriteHeight,slimeIslandBase} from '../dist/engine/structure-terrain.js';
import {verifyMapPoint} from '../dist/engine/point-verification.js';
import {surfaceStructures} from '../dist/engine/surface-structures.js';
import {createProvider} from '../dist/packs/rwg2/factory.js';
import {kinds} from '../dist/engine/catalog.js';

const limits={lowerLimit:60,upperLimit:100};
const air='minecraft:air',stone='minecraft:stone';
const flat=(x,y,z)=>y<=60?stone:air;

test('Roguelike entrance checks water, the height band and both inclusive 9×9 planes',()=>{
  assert.equal(rogueGround(flat,0,0,limits),60);
  for(const [height,block] of [[100,'minecraft:grass'],[83,'minecraft:flowing_water']])
    assert.equal(rogueGround((x,y,z)=>y===height?block:flat(x,y,z),0,0,limits),null);
  assert.equal(rogueGround((x,y,z)=>y===60?'minecraft:grass':flat(x,y,z),0,0,limits),null);
  assert.equal(rogueGround((x,y,z)=>x===4&&z===-4&&y===64?stone:flat(x,y,z),0,0,limits),null);
  for(const holes of [8,9]) {
    const sample=(x,y,z)=>z===4 && x+4<holes && y===57?air:flat(x,y,z);
    assert.equal(rogueGround(sample,0,0,limits),holes===8?60:null);
  }
});

test('point terrain uses X-major chunk blocks across negative boundaries and rejects missing data',()=>{
  const made=[];
  const engine={structureBlocks(cx,cz){
    made.push([cx,cz]);const b=new Int16Array(65536);b[(15*16+3)*256+88]=1;return b;
  }};
  const block=terrainReader(engine,[air,stone]);
  assert.equal(block(-1,88,3),stone);assert.equal(block(-1,87,3),air);
  assert.equal(block(15,88,3),stone);assert.deepEqual(made,[[-1,0],[0,0]]);
  assert.equal(villageSurface((x,y,z)=>y<(x===4?100:70)?stone:air,0,0),70);
  assert.throws(()=>terrainReader({structureBlocks:()=>[]},[air])(0,0,0));
});

async function fixture(pack,seed) {
  const root=new URL('../dist/packs/'+pack+'/',import.meta.url);
  const engine=await import(new URL('selection.js',root));
  const profile=JSON.parse(await readFile(new URL('profile.json',root)));
  const provider=createProvider(engine,profile);
  const world={dimension:'overworld',seed};
  const check=(kind,subtype,x,z)=>verifyMapPoint((_action,q,ctx)=>provider.verifyStructurePoint(q,ctx),world,{kind,subtype,x,z},'STRUCTURE');
  return {provider,world,check,engine,profile};
}

test('both RWG2 versions recover saved village starts, including sites near rivers and low terrain',async()=>{
  for(const [pack,seed,x,z,expectedY] of [
    ['rwg2','507979294425692645',196,116,94],
    ['rwg2','507979294425692645',996,4],
    ['rwg2-209','1',276,260],
    ['rwg2-209','-47',132,20],
  ]) {
    const {check}=await fixture(pack,seed);
    const r=await check('VILLAGE','',x,z);
    assert.equal(r.basis,'villageTerrain');
    assert.deepEqual([r.options[0].x,r.options[0].z],[x,z]);
    if(expectedY!==undefined)assert.equal(r.options[0].groundY,expectedY);
  }
});

test('biome-only map pin and terrain correction agree with the saved entrance stair shaft for seed 2',async()=>{
  const {world,check,engine,profile}=await fixture('rwg2-209','2');
  engine.configure('2');
  const q={...world,bounds:{minX:96,minZ:-211,maxX:97,maxZ:-210},excludedKinds:['THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR']};
  const biomeAt=(x,z)=>engine.finalChunk(x>>4,z>>4)[(z&15)*16+(x&15)];
  const [pin]=await surfaceStructures(q,biomeAt,profile.surface);
  assert.ok(pin);
  const r=await check(pin.kind,pin.subtype,pin.x,pin.z);
  assert.equal(r.basis,'rogueTerrain');
  assert.deepEqual(r.options.map(m=>[m.subtype,m.x,m.z,m.groundY]),[['FOREST',15,-374,73]]);
  assert.equal(await check(pin.kind,'OTHER',pin.x,pin.z),null);
});

test('only a completed location replay can report no Roguelike entrance',async()=>{
  const marker={kind:'ROGUELIKE_DUNGEON',subtype:'FOREST',x:1839,z:2207};
  const {check,world}=await fixture('rwg2-209','1');
  assert.deepEqual(await check(marker.kind,marker.subtype,marker.x,marker.z),{basis:'rogueTerrain',options:[null]});
  assert.equal(await verifyMapPoint(async()=>[],world,marker,'STRUCTURE'),null);
  assert.deepEqual(await verifyMapPoint(async()=>[marker],world,marker,'STRUCTURE'),{basis:'rogueSeed',options:[marker]});
});

test('wild nodes use the first cave opening above Y=5 and consume the original 0..3 roll',()=>{
  const rng={nextInt:n=>{assert.equal(n,4);return 2;}};
  const cave=(_x,y)=>y===12 || y>90?air:stone;
  assert.equal(wildNodeHeight(cave,0,0,rng),12);
  assert.equal(wildNodeHeight((_x,y)=>y===14?'minecraft:snow_layer':cave(0,y),0,0,rng),null);
  assert.equal(wildNodeHeight((_x,y)=>y>=12?air:stone,0,0,rng),14);
  assert.equal(wildNodeHeight(()=>stone,0,0,rng),null);
});

test('eldritch rings test the five native columns, ground IDs and thin cover rather than a uniform square',()=>{
  const ground=(x,y,z)=>y<=64?stone:air;
  assert.equal(eldritchAltarHeight(ground,0,0),65);
  for(const [dx,dz] of [[-3,-3],[0,0],[3,0],[3,3],[0,3]]) {
    const wet=(x,y,z)=>x===dx&&z===dz&&y===64?'minecraft:water':ground(x,y,z);
    assert.equal(eldritchAltarHeight(wet,0,0),null);
    assert.equal(altarSurfaceSupported(wet,0,0),false);
  }
  assert.equal(eldritchAltarHeight((x,y,z)=>x===-3&&z===3&&y===64?'minecraft:water':ground(x,y,z),0,0),65);
  assert.equal(eldritchAltarHeight((x,y,z)=>y===65?'minecraft:snow_layer':ground(x,y,z),0,0),65);
  const steep=(x,y,z)=>x===3&&z===3&&y<=66?stone:ground(x,y,z);
  assert.equal(eldritchAltarHeight(steep,0,0),null);
  assert.equal(altarSurfaceSupported(steep,0,0),true);
  assert.equal(altarSurfaceSupported((x,y,z)=>x===3&&z===3&&y>=63?air:ground(x,y,z),0,0),false);
});

test('Thaumcraft verification distinguishes saved underground nodes, altar tiles, failed sites and stale pins',async()=>{
  for(const [pack,seed,coords,altar] of [
    ['rwg2-209','2',[-28,30,-39],[13145,123,20710]],
    ['rwg2','507979294425692645',[-32,25,-5],[-566,85,259]],
  ]) {
    const {check}=await fixture(pack,seed);
    const [x,y,z]=coords,r=await check('THAUMCRAFT_AURA_NODE','WILD',x,z);
    assert.deepEqual([r.options[0].x,r.options[0].y,r.options[0].z],coords);
    const a=await check('THAUMCRAFT_ELDRITCH_ALTAR','',altar[0],altar[2]);
    assert.equal(a.basis,'altarMaze');assert.equal(a.options[0],null);
    assert.deepEqual([a.options[1].x,a.options[1].y,a.options[1].z],altar);
    assert.equal(await check('THAUMCRAFT_AURA_NODE','WILD',altar[0],altar[2]),null);
  }
  const {check}=await fixture('rwg2-209','2');
  assert.deepEqual(await check('THAUMCRAFT_ELDRITCH_ALTAR','',13,61),{basis:'altarGround',options:[null]});
});

test('the altar map filter rejects only water or missing support and leaves the other ground checks to verification',async()=>{
  const kind='THAUMCRAFT_ELDRITCH_ALTAR';
  const excludedKinds=Object.keys(kinds).filter(k=>k!==kind);
  const {engine,profile,world,check}=await fixture('rwg2-209','2');
  const calls=[];
  const provider=createProvider({...engine,altarSurface(x,z){calls.push([x,z]);return engine.altarSurface(x,z);}},profile);
  const query=(x,z,extra={})=>provider.predictStructures({...world,excludedKinds,
    bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1},...extra});
  // Hidden layer or a clipped point in the same chunk must not replay its surface.
  await query(13,61,{excludedKinds:Object.keys(kinds)});
  await query(14,61);
  assert.deepEqual(calls,[]);
  for(const [x,z,reason] of [[13,61,1],[-147,-141,2],[-305,-268,0],[13145,20710,0]]){
    const pins=await query(x,z);
    assert.equal(engine.altarSurface(x,z),reason);
    assert.deepEqual(pins.map(m=>[m.kind,m.x,m.z]),reason===0?[[kind,x,z]]:[]);
    assert.deepEqual(await query(x,z),pins);
  }
  assert.equal(calls.length,4);
  assert.deepEqual(await check(kind,'',-305,-268),{basis:'altarGround',options:[null]});
  await query(13,61,{seed:'1',excludedKinds:Object.keys(kinds)});
  await query(13,61);
  assert.equal(calls.length,5);
});

test('RWG2 puzzle masters, meteorite depth retries and unseeded slime island height respect their own footprints',()=>{
  assert.equal(puzzleMasterHeight((x,y,z)=>x===10&&z===10&&y===64?air:y<=64?stone:air,0,0),56);
  assert.equal(puzzleMasterHeight(()=>air,0,0),null);
  // Water in a neighbouring chunk is invisible to the AE2 ChunkOnly read.
  assert.equal(meteoriteHeight((x,y,z)=>x>=0?'minecraft:water':y<=101?stone:air,-1,8,128),98);
  assert.equal(meteoriteHeight((x,y,z)=>x===-2&&z===8&&y===100?'minecraft:water':y<=101?stone:air,-1,8,128),83);
  assert.equal(meteoriteHeight(()=>air,0,0,128),null);
  assert.deepEqual(slimeIslandBase((x,y,z)=>x===-16&&z===0&&y<=63?stone:air,0,16),[114,163]);
});

test('normal LootGames and AE2 return the saved master or meteorite centre through point verification',async()=>{
  const {provider,world}=await fixture('rwg2','507979294425692645');
  const config={modStructures:{lootGamesEnabled:true,meteoritesEnabled:true}};
  for(const [kind,subtype,x,y,z] of [
    ['LOOTGAMES_DUNGEON','RWG2_STANDARD',-8,121,-136],['AE2_METEORITE','SURFACE_BIASED',-112,194,-171],
  ]) {
    const r=await verifyMapPoint((_action,q,ctx)=>provider.verifyStructurePoint(q,ctx),{...world,config},{kind,subtype,x,z},'STRUCTURE');
    assert.deepEqual(r.options.map(m=>[m.x,m.y,m.z]),[[x,y,z]]);
  }
});
