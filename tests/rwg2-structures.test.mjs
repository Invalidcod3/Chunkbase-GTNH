import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as engine from '../dist/packs/rwg2/selection.js';
import {createSpawnPredictor} from '../dist/engine/spawn.js';
import {createRwg2Structures,monumentCandidate} from '../dist/engine/rwg2-structures.js';
import {markerTypeKey,kinds} from '../dist/engine/catalog.js';
import {restoreStructureFilters,structureFilterCounts} from '../dist/structure-filters.js';
import {mapHarness} from './helpers/map-view.mjs';
import {journeyMap} from '../dist/export.js';

const read=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),'utf8'));
const fixtures=await read('./fixtures/rwg2-structures-reference.json');
const profile=await read('../dist/packs/rwg2/profile.json');
const provenance=await read('../dist/packs/rwg2/provenance.json');
const hashArray=values=>values.reduce((h,v)=>(Math.imul(h,31)+v)|0,1);
const bits=value=>{const b=new ArrayBuffer(4),v=new DataView(b);v.setFloat32(0,value);return v.getInt32(0);};

test('RWG2 browser post-cave surfaces, solid/air masks, heights and landmark centres match original-JAR JVM replay',()=>{
  let seed;const lava=[],river=[];
  for(const f of fixtures.chunks){
    if(seed!==f.seed){seed=f.seed;engine.configure(seed);}
    assert.deepEqual([...engine.surfaces(...f.chunk)],f.surfaces,`surface ${seed} / ${f.chunk}`);
    assert.equal(hashArray(engine.mask(...f.chunk)),f.maskHash,`mask ${seed} / ${f.chunk}`);
    assert.equal(bits(engine.rawHeight(f.chunk[0]*16+8,f.chunk[1]*16+8)),f.heightBits);
    assert.deepEqual([...engine.landmarkChunk(...f.chunk)],f.landmarks,`landmark ${seed} / ${f.chunk}`);
    if(f.landmarks[0])lava.push(f);
    if(f.landmarks[3])river.push(f);
  }
  assert.ok(fixtures.chunks.length>=100);assert.ok(lava.length>=4);
  assert.ok(river.length>=4);
});

test('RWG2 seed-only spawn uses the BOP walk and survives long seeds, repeated results and cancellation',async()=>{
  const spawn=createSpawnPredictor(profile.spawn,async()=>({configureSeed:engine.configure,surfaces:engine.surfaces}),{yieldTask:async()=>{}});
  for(const f of fixtures.spawn){
    const q={seed:f.seed,dimension:'overworld'},m=await spawn(q);
    assert.equal(m.status,'ESTIMATED');assert.equal(m.certainty,'POSSIBLE');assert.equal(m.y,undefined);
    for(const k of ['x','z','attempts','viable'])assert.equal(m[k],f[k],`${f.seed} ${k}`);
    m.x++;assert.equal((await spawn(q)).x,f.x);
  }
  await assert.rejects(spawn({seed:'0',dimension:'overworld'},{signal:AbortSignal.abort()}),/CANCELLED/);
  assert.ok(fixtures.spawn.some(s=>s.attempts>0));
});

test('RWG2 landmark outputs preserve fixed heights, subtype filtering, boundaries and cached results',async()=>{
  const predict=createRwg2Structures(engine,{...profile.structures,monuments:false},profile.villages.biomeNamesById);
  for(const f of fixtures.chunks.filter(f=>f.landmarks[0])){
    engine.configure(f.seed);const [cx,cz]=f.chunk;
    const q={seed:f.seed,dimension:'overworld',bounds:{minX:cx*16,minZ:cz*16,maxX:cx*16+16,maxZ:cz*16+16}};
    const markers=await predict(q,()=>0);
    const m=markers.find(m=>m.x===f.landmarks[1]&&m.z===f.landmarks[2]);
    assert.ok(m);assert.equal(m.y,39);assert.equal(m.certainty,'TERRAIN_CANDIDATE');
    const hidden=await predict({...q,excludedKinds:[markerTypeKey(m)]},()=>0);
    assert.ok(!hidden.some(n=>n.x===m.x&&n.z===m.z));
    assert.deepEqual(await predict(q,()=>0),markers);
    const clipped=await predict({...q,bounds:{...q.bounds,maxX:m.x}},()=>0);
    assert.ok(!clipped.some(n=>n.x===m.x&&n.z===m.z));
  }
});

test('VillageNames monuments require both the deep centre and surrounding water checks',async()=>{
  const [x,z]=monumentCandidate('-47',-2,3);
  const q={seed:'-47',dimension:'overworld',bounds:{minX:x-8,minZ:z-8,maxX:x+8,maxZ:z+8}};
  const build=()=>createRwg2Structures({landmarkChunk:()=>[0,0,0,0,0,0]}, {...profile.structures,decorations:false}, {0:'Ocean',24:'Deep Ocean',1:'Plains'});
  const yes=await build()(q,()=>24);assert.equal(yes.length,1);assert.equal(yes[0].kind,'OCEAN_MONUMENT');
  assert.deepEqual(await build()(q,()=>0),[]);
  assert.deepEqual(await build()(q,(px,pz)=>px===x+7&&pz===z+7?1:24),[]);
  assert.deepEqual(await build()(q,(px,pz)=>Math.abs(px-x)<=4&&Math.abs(pz-z)<=4?24:0),yes);
});

test('native desktop fixed landmark cases choose LootGames, Nether and Twilight portals with the same signed mix',async()=>{
  // Rwg2StructurePredictorTest: the centre (-3,8), seeds 0/3/6/16.
  const q={dimension:'overworld',bounds:{minX:-16,minZ:0,maxX:0,maxZ:16}};
  const run=(seed,river,extra={})=>createRwg2Structures({landmarkChunk:()=>river?[0,0,0,1,-3,8]:[1,-3,8,0,0,0]},
    {...profile.structures,monuments:false,...extra},{})({...q,seed:String(seed)},()=>0);
  assert.deepEqual((await run(0,false)).map(m=>[m.kind,m.y]),[['LOOTGAMES_DUNGEON',39]]);
  assert.deepEqual((await run(6,false)).map(m=>[m.kind,m.y]),[['RWG2_NETHER_PORTAL',39]]);
  assert.deepEqual((await run(0,true)).map(m=>[m.kind,m.y]),[['LOOTGAMES_DUNGEON',66]]);
  assert.deepEqual(await run(3,true),[]);
  assert.deepEqual((await run(16,true)).map(m=>[m.kind,m.y]),[['RWG2_TWILIGHT_PORTAL',64]]);
  assert.deepEqual((await run(16,true,{twilight:false})).map(m=>[m.kind,m.y]),[['LOOTGAMES_DUNGEON',66]]);
  assert.deepEqual(await run(16,true,{twilight:false,loot:false}),[]);
});

test('LootGames lava and river layers match desktop colors and filter independently of ordinary dungeons',async t=>{
  const markers=['RWG2_STANDARD','RWG2_LAVA_CAVE','RWG2_RIVER_CHAMBER'].map(subtype=>({kind:'LOOTGAMES_DUNGEON',subtype,x:0,z:0}));
  const keys=markers.map(markerTypeKey);
  assert.deepEqual(keys,['LOOTGAMES_DUNGEON_NORMAL','RWG2_LAVA_CAVE_GAME','RWG2_RIVER_CHAMBER_GAME']);
  assert.equal(kinds[keys[1]].color,'#e67532');assert.equal(kinds[keys[2]].color,'#46bbd0');
  assert.deepEqual([...structureFilterCounts(markers)],keys.map(k=>[k,1]));
  const {map}=mapHarness(t);
  map.setWorld('0','overworld');
  map.markers=markers;
  map.filtered=restoreStructureFilters(['LOOTGAMES_DUNGEON_RWG2_CHAMBER']);
  assert.deepEqual(map.visibleMarkers(),[markers[0]]);
  map.filtered.delete(keys[2]);
  assert.deepEqual(map.visibleMarkers(),[markers[0],markers[2]]);
  assert.deepEqual(restoreStructureFilters([...map.filtered]),map.filtered);
  const predict=createRwg2Structures({landmarkChunk:()=>[1,-3,8,1,-3,8]}, {...profile.structures,monuments:false},{});
  const q={seed:'0',dimension:'overworld',bounds:{minX:-16,minZ:0,maxX:0,maxZ:16}};
  assert.deepEqual((await predict({...q,excludedKinds:[keys[1]]},()=>0)).map(markerTypeKey),[keys[2]]);
  assert.deepEqual((await predict({...q,excludedKinds:[keys[2]]},()=>0)).map(markerTypeKey),[keys[1]]);
  assert.deepEqual((await predict(q,()=>0)).map(markerTypeKey),keys.slice(1));
});

test('RWG2 JourneyMap export preserves portal/chamber/dungeon heights and leaves estimated spawn height selectable',async()=>{
  const markers=[{kind:'RWG2_NETHER_PORTAL',y:39},{kind:'RWG2_TWILIGHT_PORTAL',y:64},
    {kind:'LOOTGAMES_DUNGEON',subtype:'RWG2_RIVER_CHAMBER',y:66},{kind:'VANILLA_SPAWNER_DUNGEON',subtype:'29',y:29},
    {kind:'WORLD_SPAWN',status:'ESTIMATED'}].map(m=>({...m,x:-3,z:8,certainty:'POSSIBLE'}));
  const bytes=Buffer.from(await journeyMap(markers,{seed:'-47',dimension:'overworld',dimensionId:0},72).arrayBuffer());
  const ys=[];let offset=0;
  while(bytes.readUInt32LE(offset)===0x04034b50){
    const size=bytes.readUInt32LE(offset+18),name=bytes.readUInt16LE(offset+26),start=offset+30+name;
    if(bytes.subarray(offset+30,start).toString().endsWith('.json'))ys.push(JSON.parse(bytes.subarray(start,start+size)).y);
    offset=start+size;
  }
  assert.deepEqual(ys,[39,64,66,29,72]);
  assert.notEqual(markerTypeKey({kind:'LOOTGAMES_DUNGEON',subtype:'RWG2_STANDARD'}),markerTypeKey(markers[2]));
});

test('RWG2 extended fixture provenance and advertised capabilities are complete',async()=>{
  assert.equal(createHash('sha256').update(await readFile(new URL('./fixtures/rwg2-structures-reference.json',import.meta.url))).digest('hex'),provenance.structuresReferenceSha256);
  const registry=await read('../dist/packs/registry.json');const d=registry.packs.find(p=>p.id==='rwg2-smooth-2.0.6').dimensions[0];
  assert.ok(d.capabilities.includes('spawn'));
  for(const k of ['OCEAN_MONUMENT','RWG2_NETHER_PORTAL','RWG2_TWILIGHT_PORTAL','RWG2_LAVA_CAVE_GAME','RWG2_RIVER_CHAMBER_GAME','ROGUELIKE_DUNGEON','THAUMCRAFT_AURA_NODE','VANILLA_SPAWNER_DUNGEON'])assert.ok(d.structureKinds.includes(k));
});
