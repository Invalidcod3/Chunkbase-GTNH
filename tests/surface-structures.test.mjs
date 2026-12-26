import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceStructures,validateSurfaceProfile,rogueTower} from '../dist/engine/surface-structures.js';
import {roguelikeTypes,markerTypeKey,kinds} from '../dist/engine/catalog.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';
const setting={weight:1,names:null,tags:null,whitelist:null,tower:'PLAINS'};
const profile={schemaVersion:1,thaumcraft:{genAura:true,genStructure:true,genTrees:true,genCinnibar:false,genAmber:false,genInfusedStone:false,nodeRarity:5,dimensionBlacklist:-1},roguelike:{natural:true,novelty:true,frequency:10,base:setting,builtin:[setting],custom:[],blacklist:[],whitelist:[0]},biomes:{1:{name:'Test',tags:['PLAINS'],blacklist:-1,greatwood:.3,silverwood:true,hotSand:false,temple:null}}};
const q={seed:'9007199254740993',dimension:'overworld',bounds:{minX:-513,minZ:-257,maxX:511,maxZ:767}};
test('Alpha requests surface blocks only for visible altars, and cave blocks for point checks',async()=>{
 const kind='THAUMCRAFT_ELDRITCH_ALTAR',excludedKinds=Object.keys(kinds).filter(k=>k!==kind);
 const [pin]=await surfaceStructures({...q,excludedKinds},()=>1,profile);
 const {x,z}=pin,bounds={minX:x,minZ:z,maxX:x+1,maxZ:z+1},query={...q,excludedKinds,bounds};
 const water=new Int16Array(65536),stone=new Int16Array(65536);
 for(let col=0;col<256;col++){water.fill(2,col*256,col*256+63);stone.fill(1,col*256,col*256+63);}
 const seeds=[];let loads=0,surfaces=0,caves=0;
 const provider=createRwgProvider({configure(){},finalChunk:()=>new Int32Array(256).fill(1)},
   {groups:{snow:[1],cold:[1],hot:[1],wet:[],small:[]}}, {}, {
     surfaceProfile:profile,spawnProfile:{schemaVersion:1,grassBiomes:[1],blocks:['minecraft:air','minecraft:stone','minecraft:water']},
     loadStructureTerrain:async()=>{loads++;return {
       configureSeed:seed=>seeds.push(seed),surfaceBlocks(){surfaces++;return water;},structureBlocks(){caves++;return stone;},
     };},
   });
 await provider.predictStructures({...query,excludedKinds:Object.keys(kinds)});
 assert.equal(loads,0);
 assert.deepEqual(await provider.predictStructures(query),[]);
 assert.deepEqual(await provider.predictStructures(query),[]);
 assert.deepEqual([loads,surfaces,caves],[1,1,0]);
 const check=seed=>provider.verifyStructurePoint({...query,seed,verifyStructure:{kind,subtype:''}});
 const result=await check(q.seed);
 assert.equal(result.basis,'altarMaze');assert.equal(result.options[1].y,63);
 assert.ok(caves>0);
 await check('1');await provider.predictStructures(query);
 assert.deepEqual(seeds,[q.seed,'1',q.seed]);assert.equal(surfaces,2);
});
test('surface queries split at non-chunk boundaries without omissions or duplicates',async()=>{
 const p=validateSurfaceProfile(profile),all=await surfaceStructures(q,()=>1,p);
 const left=await surfaceStructures({...q,bounds:{...q.bounds,maxX:-11}},()=>1,p),right=await surfaceStructures({...q,bounds:{...q.bounds,minX:-11}},()=>1,p);
 const canonical=a=>a.map(d=>`${d.kind}:${d.x}:${d.z}:${d.subtype}`).sort();
 assert.deepEqual(canonical([...left,...right]),canonical(all));assert.ok(all.some(d=>d.kind==='ROGUELIKE_DUNGEON'));assert.ok(all.some(d=>d.kind==='THAUMCRAFT_AURA_NODE'));assert.ok(all.some(d=>d.kind==='THAUMCRAFT_ELDRITCH_ALTAR'));
});
test('disabled layers skip terrain work while hiding one TC layer preserves later RNG',async()=>{
 const kinds=['ROGUELIKE_DUNGEON','THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR'];
 assert.deepEqual(await surfaceStructures({...q,excludedKinds:kinds},()=>{throw Error('Unnecessary terrain');},profile),[]);
 const all=await surfaceStructures(q,()=>1,profile);
 const filtered=await surfaceStructures({...q,excludedKinds:['THAUMCRAFT_AURA_NODE']},()=>1,profile);
 assert.deepEqual(filtered,all.filter(d=>d.kind!=='THAUMCRAFT_AURA_NODE'));
});

test('hidden Rogue subtypes skip sampling only when every configured tower is hidden',async()=>{
 const tc=['THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR'],keys=roguelikeTypes.map(t=>t.key);
 assert.deepEqual(await surfaceStructures({...q,excludedKinds:[...tc,...keys]},()=>{throw Error('Unnecessary terrain');},profile),[]);
 const p=structuredClone(profile);p.roguelike.builtin.push({...setting,tower:'DESERT'});
 const all=await surfaceStructures({...q,excludedKinds:tc},()=>1,p);
 const plains=markerTypeKey({kind:'ROGUELIKE_DUNGEON',subtype:'PLAINS'});
 assert.ok(all.some(m=>m.subtype==='PLAINS'));assert.ok(all.some(m=>m.subtype==='DESERT'));
 assert.deepEqual(await surfaceStructures({...q,excludedKinds:[...tc,plains]},()=>1,p),all.filter(m=>m.subtype!=='PLAINS'));
 p.roguelike.custom=[{...setting,tower:'CUSTOM_UNKNOWN'}];
 const custom=await surfaceStructures({...q,excludedKinds:[...tc,...keys]},()=>1,p);
 assert.ok(custom.length);assert.ok(custom.every(m=>m.subtype==='CUSTOM_UNKNOWN'));
});
test('unknown biome and cancellation fail explicitly; configuration stays immutable',async()=>{
 const p=validateSurfaceProfile(profile),before=JSON.stringify(p),control=new AbortController();
 await assert.rejects(surfaceStructures(q,()=>999,p),/缺少群系/);
 await assert.rejects(surfaceStructures(q,()=>1,p,{signal:control.signal,now:(()=>{let n=0;return()=>n+=20;})(),yieldTask:async()=>control.abort()}),/CANCELLED/);
 assert.equal(JSON.stringify(p),before);
});
test('Rogue consumes builtin roll before custom override and combines dimension whitelists',()=>{
 const calls=[],random={nextInt:n=>{calls.push(n);return n-1;}},p=structuredClone(profile.roguelike);
 p.builtin=[{...setting,weight:4}];p.custom=[{...setting,weight:2,tower:'DESERT',whitelist:[1]}];
 assert.equal(rogueTower(profile.biomes[1],random,p),'DESERT');assert.deepEqual(calls,[4,2]);
 p.blacklist=[0];assert.equal(rogueTower(profile.biomes[1],random,p),null);
});
test('ore generation suppresses unstable TC predictions and rejected Rogue biomes produce no dungeon',async()=>{
 const p=structuredClone(profile);p.biomes[1].tags=['RIVER'];
 const provider=()=>createRwgProvider({}, {groups:{snow:[],cold:[],hot:[],wet:[],small:[]}}, {}, {surfaceProfile:p});
 assert.equal(provider().thaumcraftOresEnabled,false);
 for(const key of ['genCinnibar','genAmber','genInfusedStone']){
   p.thaumcraft[key]=true;
   assert.equal(provider().thaumcraftOresEnabled,true);
   assert.deepEqual(await surfaceStructures(q,()=>1,p),[]);
   p.thaumcraft[key]=false;
 }
});
