import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {defaults, validateConfig} from '../dist/engine/config.js';
import {findProvider, validateRegistry, registerPackBiomes} from '../dist/engine/packs.js';
import {overworldMetadata} from '../dist/engine/overworld.js';
import {readPreferences, writePreferences} from '../dist/preferences.js';
import {mergePackRegistries} from '../tools/merge-pack-registry.mjs';
import {WorkerClient} from '../dist/engine/worker-client.js';

const pack=(id,generators,capabilities=['biomes','structures'])=>({id,apiVersion:1,browserExecutable:true,entry:`./${id}/provider.js`,
  ...(generators?{overworldGenerators:generators}:{}),dimensions:[{key:'overworld',capabilities}],biomes:[]});

test('Smooth is the default and config/preferences preserve explicit Alpha and signed long seeds',()=>{
  assert.equal(defaults.overworldGenerator,'rwg2-smooth-291');
  assert.equal(validateConfig({schemaVersion:2}).overworldGenerator,'rwg2-smooth-291');
  for(const bad of ['RWG2','auto','',null,3])assert.throws(()=>validateConfig({schemaVersion:2,overworldGenerator:bad}),/世界生成模式/);
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const state={seed:'9007199254740993',dimension:'overworld',markerMode:'STRUCTURE',x:-512,z:1024,level:0,filtered:[],
    resourceFilter:{id:'',text:'',minimum:0,minY:0,maxY:255},flags:{showBiomes:true,showStructures:true,grid:true,inertia:true,smooth:false},
    config:{...defaults,overworldGenerator:'rwg-alpha'}};
  writePreferences(storage,'world',state);
  const restored=readPreferences(storage,'world',['overworld']);
  assert.equal(restored.config.overworldGenerator,'rwg-alpha');assert.equal(restored.seed,state.seed);
});

test('routing separates both generators, shares resource providers and never falls back to Alpha on Smooth failure',()=>{
  const alpha=pack('alpha'),smooth=pack('smooth',['rwg2-smooth-291']),resources=pack('resources',null,['resources']);
  const a={},s={},r={},installed=[{descriptor:alpha,provider:a},{descriptor:smooth,provider:s},{descriptor:resources,provider:r}];
  assert.equal(findProvider(installed,'overworld','sampleBiomes'),s);
  assert.equal(findProvider(installed,'overworld','sampleBiomes',{overworldGenerator:'rwg-alpha'}),a);
  for(const mode of ['rwg2-smooth','rwg-alpha'])assert.equal(findProvider(installed,'overworld','predictResources',{overworldGenerator:mode}),r);
  installed[1].error=new Error('broken Smooth');
  assert.throws(()=>findProvider(installed,'overworld','sampleBiomes'),/broken Smooth/);
  assert.equal(findProvider(installed,'overworld','sampleBiomes',{overworldGenerator:'rwg-alpha'}),a);
  assert.throws(()=>findProvider(installed.slice(0,1),'overworld','sampleBiomes'),/RWG2 Smooth/);
  assert.throws(()=>validateRegistry({schemaVersion:1,packs:[{...smooth,overworldGenerators:['bogus']}]},'https://test/packs/registry.json'),/generators/);
});

test('switching metadata drops the previous palette/spawn/structure capabilities while keeping shared resources',()=>{
  const alpha=pack('alpha',null,['biomes','structures','spawn']),smooth=pack('smooth',['rwg2-smooth-291']),resources=pack('resources',null,['resources']);
  alpha.biomes=[{key:'alpha:forest'}];smooth.biomes=[{key:'smooth:ocean'}];
  alpha.dimensions[0].structureKinds=['VANILLA_SPAWNER_DUNGEON'];
  smooth.dimensions[0].structureKinds=['VILLAGE'];smooth.dimensions[0].biomePreview='direct';
  const base={key:'overworld',map:false,structures:true},packs=[alpha,smooth,resources];
  const a=overworldMetadata(base,packs,'rwg-alpha'),s=overworldMetadata(base,packs,'rwg2-smooth-291');
  assert.deepEqual(a.biomeKeys,['alpha:forest']);assert.equal(a.spawn,true);
  assert.deepEqual(s.biomeKeys,['smooth:ocean']);assert.equal(s.spawn,undefined);assert.equal(s.resources,true);
  assert.deepEqual(s.structureKinds,['VILLAGE']);assert.equal(s.biomePreview,'direct');
  assert.deepEqual(overworldMetadata(base,packs,'rwg-alpha'),a);
});

test('release merging retains legacy runtime plus the current bundled Smooth engine without duplicate IDs',()=>{
  const alpha=pack('alpha'),old=pack('smooth',['rwg2-smooth']),current={...old,environmentId:'new'};
  const merged=mergePackRegistries({schemaVersion:1,packs:[alpha,old]},{schemaVersion:1,packs:[current]});
  assert.deepEqual(merged.packs,[alpha,current]);
});

test.before(async()=>{
  const registry=JSON.parse(await readFile(new URL('../dist/packs/registry.json',import.meta.url),'utf8'));
  for(const p of registry.packs)registerPackBiomes(p);
});
for (const deviceMemory of [2,8]) test(`actual browser worker routes Smooth and isolates terrain, spawn and dungeons (device memory hint ${deviceMemory} GiB)`,async()=>{
  const adapter=()=>{
    const w=new Worker(new URL('./helpers/compute-worker.mjs',import.meta.url),{workerData:{deviceMemory}});
    const bridge={postMessage:(...args)=>w.postMessage(...args),terminate:()=>w.terminate()};
    w.on('message',data=>bridge.onmessage?.({data}));w.on('error',error=>bridge.onerror?.(error));return bridge;
  };
  const client=new WorkerClient(adapter);
  try{
    const q={seed:'0',dimension:'overworld',x:0,z:0,width:16,height:16,step:1,config:{...defaults}};
    const result=await client.request('sampleBiomes',q);
    assert.equal(result.length,256);
    const spawn=await client.request('predictSpawn',{...q,seed:'-47'});
    assert.deepEqual([spawn.status,spawn.source,spawn.x,spawn.z],['ESTIMATED','RWG2',145,63]);
    const markers=await client.request('predictStructures',{seed:'0',dimension:'overworld',config:{...defaults},
      bounds:{minX:0,minZ:0,maxX:32,maxZ:32},excludedKinds:['VANILLA_SPAWNER_DUNGEON']});
    assert.ok(markers.some(m=>m.kind==='WORLD_SPAWN'&&m.x===0&&m.z===0));
    assert.ok(markers.some(m=>m.kind==='THAUMCRAFT_AURA_NODE'&&m.x===26&&m.z===22));
    // First room in the native 2.9.1 seed-5 mine corridor fixture.
    const dungeonQuery={seed:'5',dimension:'overworld',config:{...defaults},structureGroup:'dungeons',
      bounds:{minX:248,minZ:-56,maxX:264,maxZ:-40}};
    const dungeons=await client.request('predictStructures',dungeonQuery);
    assert.deepEqual(dungeons.map(m=>[m.kind,m.x,m.y,m.z]),[['VANILLA_SPAWNER_DUNGEON',252,18,-56]]);
    const legacy=await client.request('predictStructures',{...dungeonQuery,seed:'0',config:{...defaults,overworldGenerator:'rwg2-smooth'},
      bounds:{minX:2040,minZ:2000,maxX:2056,maxZ:2016}});
    assert.ok(legacy.some(m=>m.kind==='VANILLA_SPAWNER_DUNGEON'&&m.x===2046&&m.z===2008&&m.y===59));
    await client.request('predictStructures',{...dungeonQuery,seed:'-47'});
    assert.deepEqual(await client.request('predictStructures',dungeonQuery),dungeons);
    assert.deepEqual(await client.request('sampleBiomes',q),result,'spawn/dungeon seeds cannot change map replay');
    const pending=client.request('sampleBiomes',{...q,x:-4096,z:-4096,width:128,height:128,step:4});
    const rejected=assert.rejects(pending,/CANCELLED/);client.reset();await rejected;
    // Base dist contains no Alpha runtime; it must not accidentally render Smooth.
    assert.equal(await client.request('sampleBiomes',{...q,config:{...defaults,overworldGenerator:'rwg-alpha'}}),null);
    const restored=await client.request('sampleBiomes',q);
    assert.deepEqual(restored,result);
    const older={...q,config:{...defaults,overworldGenerator:'rwg2-smooth'}};
    const olderTerrain=await client.request('sampleBiomes',older);
    const olderSpawn=await client.request('predictSpawn',{...older,seed:'-47'});
    assert.deepEqual([olderSpawn.x,olderSpawn.z],[145,63]);
    assert.deepEqual(await client.request('sampleBiomes',older),olderTerrain);
  }finally{client.close();}
});
