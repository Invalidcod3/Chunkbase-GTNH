import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {predictStructures} from '../dist/engine/native.js';
import {rwgStructures} from '../dist/engine/rwg-structures.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';
import {mineshaftPlan,forgePlan} from '../dist/engine/gpu-compute-plans.js';
import {predictModStructures} from '../dist/engine/mod-structures.js';
import {markerTypeKey} from '../dist/engine/catalog.js';

const q={seed:'-863592958400900545',dimension:'overworld',bounds:{minX:-1024,minZ:-1024,maxX:1024,maxZ:1024},config:{
  modStructures:{lootGamesEnabled:true,lootGamesRhombus:5,meteoritesEnabled:true,meteoriteDistance:129,
    slimeOverworldEnabled:true,slimeNetherEnabled:true,slimeRarity:37,netherSpiresEnabled:true,netherSpireChance:19}}};

test('hidden common structures preserve every visible marker and skip village terrain checks',async()=>{
  const all=await rwgStructures(q,()=>true,{yieldTask:async()=>{}});
  for(const kind of ['STRONGHOLD','MINESHAFT','VILLAGE','LOOTGAMES_DUNGEON','AE2_METEORITE','TINKERS_SLIME_ISLAND']){
    assert.ok(all.some(m=>m.kind===kind||markerTypeKey(m)===kind),kind+' positive coverage');
    const filtered=await rwgStructures({...q,excludedKinds:[kind]},()=>{
      assert.notEqual(kind,'VILLAGE','hidden village must not evaluate terrain');return true;
    },{yieldTask:async()=>{}});
    assert.deepEqual(filtered,all.filter(m=>m.kind!==kind&&markerTypeKey(m)!==kind));
  }
  assert.equal(mineshaftPlan({...q,excludedKinds:['MINESHAFT']}),null);
  assert.equal(forgePlan({...q,excludedKinds:['TINKERS_SLIME_ISLAND']}),null);
  assert.deepEqual(await rwgStructures({...q,excludedKinds:['LOOTGAMES_DUNGEON_NORMAL']},()=>true,{yieldTask:async()=>{}}),all);
});

test('GPU Forge plans and precomputed candidates also respect individual hidden layers',()=>{
  const query={...q,dimension:'nether'},all=predictModStructures(query);
  for(const kind of ['TINKERS_NETHER_SLIME_ISLAND','AUTOMAGY_NETHER_SPIRE']){
    const filtered={...query,excludedKinds:[kind]},plan=forgePlan(filtered);
    assert.ok(all.some(m=>m.kind===kind));assert.ok(plan);
    const candidates=plan.markers(plan.reference());
    assert.deepEqual(predictModStructures(filtered,candidates),all.filter(m=>m.kind!==kind));
    const oldCandidates={slime:all.filter(m=>m.kind==='TINKERS_NETHER_SLIME_ISLAND'),spires:all.filter(m=>m.kind==='AUTOMAGY_NETHER_SPIRE')};
    assert.deepEqual(predictModStructures(filtered,oldCandidates),all.filter(m=>m.kind!==kind));
  }
  assert.equal(forgePlan({...query,excludedKinds:['TINKERS_NETHER_SLIME_ISLAND','AUTOMAGY_NETHER_SPIRE']}),null);
  const overworld=predictStructures(q);
  assert.deepEqual(predictStructures({...q,excludedKinds:['LOOTGAMES_DUNGEON']}),overworld.filter(m=>m.kind!=='LOOTGAMES_DUNGEON'));
});

test('RWG2 ordinary LootGames filtering leaves other visible structures unchanged',async()=>{
  const originalFetch=globalThis.fetch;
  let provider;
  try {
    globalThis.fetch=async url=>new Response(await readFile(url));
    ({provider}=await import('../dist/packs/rwg2/provider.js'));
  } finally {globalThis.fetch=originalFetch;}
  const query={...q,structureGroup:'seed'},before=structuredClone(query);
  const all=await provider.predictStructures(query);
  assert.ok(all.some(m=>markerTypeKey(m)==='LOOTGAMES_DUNGEON_NORMAL'));
  const filtered=await provider.predictStructures({...query,excludedKinds:['LOOTGAMES_DUNGEON_NORMAL']});
  assert.deepEqual(filtered,all.filter(m=>markerTypeKey(m)!=='LOOTGAMES_DUNGEON_NORMAL'));
  assert.deepEqual(query,before);
});

test('hiding structures does not remove their dungeon exclusion neighbourhoods',async()=>{
  const query={...q,config:{modStructures:{}}},nearby=await rwgStructures(query,()=>true,{yieldTask:async()=>{}});
  const profile={noise:'wrapped-perlin',groups:{snow:[1],cold:[1],hot:[1],wet:[],small:[]}};
  for(const kind of ['STRONGHOLD','MINESHAFT','VILLAGE']){
    const marker=nearby.find(m=>m.kind===kind);assert.ok(marker,kind);
    for(const hidden of [false,true]){
      let heights=0;
      const engine={configure(){},villageViable:()=>true,rawHeight(){heights++;return 0;}};
      const provider=createRwgProvider(engine,profile,{1:'test:a'},{yieldTask:async()=>{},
        caveEngine:{configure(){},mask(){throw Error('height rejects caves');}},
        dungeonProfile:{undergroundLakes:false,undergroundLavaLakes:false}});
      const result=await provider.predictStructures({...query,structureGroup:'dungeons',
        bounds:{minX:marker.x,minZ:marker.z,maxX:marker.x+16,maxZ:marker.z+16},
        excludedKinds:hidden?['STRONGHOLD','MINESHAFT','VILLAGE']:[]});
      assert.deepEqual(result,[]);assert.equal(heights,0,kind+' must still exclude surrounding dungeon work');
    }
  }
});
