import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import * as engine from '../dist/packs/rwg2-209/selection.js';
import * as legacy from '../dist/packs/rwg2/selection.js';
import {createRwg2Structures} from '../dist/engine/rwg2-structures.js';
import {createSpawnPredictor} from '../dist/engine/spawn.js';
import {overworldMetadata} from '../dist/engine/overworld.js';

const read = async path => JSON.parse(await readFile(new URL(path,import.meta.url)));
const terrain = await read('./fixtures/rwg2-209-reference.json');
const reference = await read('./fixtures/rwg2-209-structures-reference.json');
const profile = await read('../dist/packs/rwg2-209/profile.json');

test('both Smooth engines and raw JVM fixtures retain their published SHA-256 after checkout',async()=>{
  for(const pack of ['rwg2','rwg2-209']){
    const hashes=await read(`../dist/packs/${pack}/provenance.json`);
    for(const [file,expected] of [
      [`../dist/packs/${pack}/selection.js`,hashes.engineSha256],
      [`./fixtures/${pack}-reference.json`,hashes.referenceSha256],
      [`./fixtures/${pack}-structures-reference.json`,hashes.structuresReferenceSha256],
    ]){
      const bytes=await readFile(new URL(file,import.meta.url));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,file);
    }
  }
});

test('the same coordinates resolve to the correct biome for each Smooth version',()=>{
  engine.configure('0');
  legacy.configure('0');
  const sample=terrain.find(f=>f.seed==='0'&&f.chunk[0]===448&&f.chunk[1]===-904);
  assert.equal(sample.ids[0],193);
  assert.equal(engine.finalChunk(448,-904)[0],193);
  assert.equal(legacy.finalChunk(448,-904)[0],328);
});

test('2.9.1 dense and sparse browser terrain match the 2.0.9 JVM fixtures',()=>{
  let previous;
  for(const {seed,chunk:[x,z],ids} of terrain){
    if(seed!==previous){engine.configure(seed);previous=seed;}
    assert.deepEqual([...engine.finalSamples(x*16+2,z*16+2,4,4,4)],
      Array.from({length:16},(_,i)=>ids[(2+4*(i>>2))*16+2+4*(i%4)]));
    assert.deepEqual([...engine.finalChunk(x,z)],ids,seed+' at '+[x,z]);
  }
});

test('the modern replay checks caves, landmark ownership, centerpiece types and spawn',async()=>{
  const predict=createRwg2Structures(engine,{...profile.structures,monuments:false},profile.villages.biomeNamesById);
  let previous,unlit=0;
  for(const {seed,chunk:[cx,cz],landmarks,maskHash} of reference.chunks){
    if(seed!==previous){engine.configure(seed);previous=seed;}
    assert.deepEqual([...engine.landmarkChunk(cx,cz)],landmarks);
    let hash=1;
    for(const b of engine.mask(cx,cz))hash=(Math.imul(31,hash)+b)|0;
    assert.equal(hash,maskHash);
    if(landmarks[3]===3){
      const markers=await predict({dimension:'overworld',seed,bounds:{minX:cx*16,minZ:cz*16,maxX:cx*16+16,maxZ:cz*16+16}},()=>0);
      assert.ok(markers.some(m=>m.kind==='RWG2_UNLIT_TWILIGHT_PORTAL'&&m.x===landmarks[4]&&m.z===landmarks[5]&&m.y===64));
      unlit++;
    }
  }
  assert.ok(unlit>0);
  const spawn=createSpawnPredictor(profile.spawn,async()=>({configureSeed:engine.configure,surfaces:engine.surfaces}));
  for(const f of reference.spawn){
    const actual=await spawn({seed:f.seed,dimension:'overworld'});
    assert.deepEqual([actual.x,actual.z,actual.attempts],[f.x,f.z,f.attempts]);
  }
});

test('both Smooth versions resolve their own engines and the registered vegetation palette',async()=>{
  const {packs}=await read('../dist/packs/registry.json');
  const keys=new Set(packs.flatMap(p=>(p.biomes||[]).map(b=>b.key)));
  for(const generator of ['rwg2-smooth','rwg2-smooth-291']){
    const [pack]=packs.filter(p=>p.overworldGenerators?.includes(generator));
    const meta=overworldMetadata({},packs,generator);
    assert.ok(meta.biomeKeys.length>50 && meta.biomeKeys.every(k=>keys.has(k)));
    assert.equal(meta.structureKinds.includes('RWG2_UNLIT_TWILIGHT_PORTAL'),generator==='rwg2-smooth-291');
    assert.equal(pack.parallelInputs.engine,generator==='rwg2-smooth'?'./rwg2/selection.js':'./rwg2-209/selection.js');
  }
});
