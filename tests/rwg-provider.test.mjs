import test from "node:test";
import assert from "node:assert/strict";
import { createRwgProvider } from "../dist/engine/rwg-provider.js";
import { rwgStructures } from "../dist/engine/rwg-structures.js";
const profile={noise:"wrapped-perlin",groups:{snow:[1],cold:[1],hot:[1],wet:[],small:[]}};

const grassSpawnProfile={schemaVersion:2,provider:'net.minecraft.world.WorldProviderSurface',blocks:['minecraft:grass'],
  spawnBiomes:[],generateCaves:true,caveClass:'net.minecraft.world.gen.MapGenCaves'};
function grassSurfaces(){
  const raw=new Int32Array(1024);
  for(let i=2;i<raw.length;i+=4)raw[i]=64;
  return raw;
}

for(const deviceMemory of [2,8]){
  test(`RWG2 resumes a cancelled spawn replay on the correct terrain seed at ${deviceMemory} GiB`,async t=>{
    t.mock.getter(globalThis,'navigator',()=>({deviceMemory,hardwareConcurrency:4}));
    await checkSpawnRetry();
  });
}

async function checkSpawnRetry(){
  const controller=new AbortController(), configured=[];
  let interrupt=true;
  const engine={
    configure(seed){configured.push(seed);},
    finalChunk(){return new Int32Array(256);},
    surfaces(){
      assert.equal(configured.at(-1),'123');
      if(interrupt){interrupt=false;controller.abort();}
      return grassSurfaces();
    },
  };
  const provider=createRwgProvider(engine,profile,{0:'test:biome'},{
    shareSpawnTerrain:true,loadSpawnEngine:()=>assert.fail('loaded a second terrain engine'),
    spawnProfile:grassSpawnProfile,
    registry:{get:()=>({index:0})},yieldTask:async()=>{},
  });
  const q={dimension:'overworld',seed:'123'}, grid={...q,seed:'456',x:0,z:0,width:1,height:1,step:1};
  await assert.rejects(provider.predictSpawn(q,{signal:controller.signal}),/CANCELLED/);
  await provider.sampleBiomes(grid);
  assert.equal((await provider.predictSpawn(q)).viable,true);
  await provider.sampleBiomes(grid);
  await provider.predictSpawn(q); // A completed result does not touch the map's warm seed.
  assert.deepEqual(configured,['123','456','123','456']);
}

test('packs without shared surface support use their dedicated spawn engine',async()=>{
  for(const shareSpawnTerrain of [true,false]){
    let loads=0;
    const seeds=[];
    const engine={configure:()=>assert.fail('configured the map engine for spawn'),finalChunk:()=>new Int32Array(256)};
    if(!shareSpawnTerrain)engine.surfaces=()=>assert.fail('pack did not opt in to shared terrain');
    const provider=createRwgProvider(engine,profile,{},{
      shareSpawnTerrain,spawnProfile:grassSpawnProfile,yieldTask:async()=>{},
      loadSpawnEngine(){
        loads++;
        return {configureSeed:seed=>seeds.push(seed),surfaces:grassSurfaces};
      },
    });
    for(const seed of ['5','9007199254740993','5']){
      assert.equal((await provider.predictSpawn({dimension:'overworld',seed})).viable,true);
    }
    assert.equal(loads,1);
    assert.deepEqual(seeds,['5','9007199254740993']);
  }
});

test('dungeon-only groups leave ordinary output and biome cache intact',async()=>{
  let samples=0,heights=0;
  const engine={configure(){},finalChunk(){samples++;return new Int32Array(256).fill(1);},villageViable:()=>true,rawHeight:()=>{heights++;return 0;}};
  const p=createRwgProvider(engine,profile,{1:'test:a'},{registry:{get:()=>({index:1})},yieldTask:async()=>{},caveEngine:{configure(){},mask(){throw new Error('height rejected');}},dungeonProfile:{undergroundLakes:false,undergroundLavaLakes:false}});
  const tile={seed:'0',dimension:'overworld',x:0,z:0,width:1,height:1,step:1},q={seed:'0',dimension:'overworld',bounds:{minX:0,minZ:0,maxX:64,maxZ:64}};
  await p.sampleBiomes(tile);
  const normal=await p.predictStructures({...q,excludedKinds:['VANILLA_SPAWNER_DUNGEON']});assert.equal(heights,0);
  assert.deepEqual(await p.predictStructures({...q,structureGroup:'dungeons'}),[]);assert.ok(heights>0);
  const count=heights;assert.deepEqual(await p.predictStructures(q),normal);assert.equal(heights,count);
  await p.sampleBiomes(tile);assert.equal(samples,1);
});
test('an incomplete raw chunk is not cached and a subsequent retry can recover',async()=>{
 let calls=0;const engine={configure(){},finalChunk(){return ++calls===1?new Int32Array(0):new Int32Array(256).fill(1);}};
 const provider=createRwgProvider(engine,profile,{1:'test:biome'},{registry:{get:()=>({index:1})}});
 const q={dimension:'overworld',seed:'0',x:0,z:0,width:1,height:1,step:1};
 await assert.rejects(provider.sampleBiomes(q),/不完整/);assert.deepEqual(Array.from(await provider.sampleBiomes(q)),[1]);assert.equal(calls,2);
});
function setup(options={}) {
  const calls=[],seeds=[];
  const engine={configure(seed){seeds.push(seed);},finalChunk(cx,cz){calls.push([cx,cz]);return Int32Array.from({length:256},(_,i)=>((cx*16+i%16)+(cz*16+Math.floor(i/16))*3)&255);}};
  const registry={get(key){return key===undefined?undefined:{index:Number(key)+100};}};
  return {provider:createRwgProvider(engine,profile,Object.fromEntries(Array.from({length:256},(_,i)=>[i,String(i)])),{registry,...options}),calls,seeds};
}
test("RWG samples across negative chunk boundaries and maps palette indices",async()=>{
  const {provider,calls}=setup(),q={dimension:"overworld",seed:"9007199254740993",x:-17,z:-2,width:14,height:9,step:3};
  const result=await provider.sampleBiomes(q);
  assert.deepEqual(Array.from(result),Array.from({length:q.width*q.height},(_,i)=>(((q.x+i%q.width*3)+(q.z+Math.floor(i/q.width)*3)*3)&255)+100));
  const count=calls.length;await provider.sampleBiomes(q);assert.equal(calls.length,count);
});
test("RWG cache is bounded and resets for a new full-width seed",async()=>{
  const {provider,calls,seeds}=setup({cacheLimit:1,rasterCacheBytes:0});
  const q={dimension:"overworld",seed:"9007199254740992",x:0,z:0,width:1,height:1,step:1};
  await provider.sampleBiomes(q);await provider.sampleBiomes({...q,x:16});await provider.sampleBiomes(q);
  assert.equal(calls.length,3);await provider.sampleBiomes({...q,seed:"9007199254740993"});
  assert.deepEqual(seeds,["9007199254740992","9007199254740993"]);
});

test('leaving RWG releases both the sample raster and raw chunks without changing its seed',async()=>{
  const {provider,calls,seeds}=setup();
  const q={dimension:'overworld',seed:'5',x:0,z:0,width:16,height:16,step:1};
  const first=await provider.sampleBiomes(q);
  assert.deepEqual(await provider.sampleBiomes(q),first);
  assert.equal(calls.length,1);
  provider.releaseCaches();
  assert.deepEqual(await provider.sampleBiomes(q),first);
  assert.equal(calls.length,2);
  assert.deepEqual(seeds,['5']);
});

const villageAtOrigin={seed:'5',dimension:'overworld',bounds:{minX:4,minZ:4,maxX:5,maxZ:5}};
function namedVillageRules(biomeNamesById) {
  return {schemaVersion:1,algorithm:'village-names-4',distance:2,separation:1,originRadius:0,
    biomeNames:['Plains'],biomeNamesById};
}

test('map and village queries share one chunk without confusing aliased, signed or wide biome IDs',async()=>{
  for(const plains of [65535,65536,-1]){
    let seed,generated=0;
    const engine={configure(value){seed=value;},finalChunk(){
      generated++;
      const ids=new Int32Array(256).fill(12);
      if(seed==='5')ids[8*16+8]=plains;
      return ids;
    }};
    const provider=createRwgProvider(engine,profile,{12:'test:shared',[plains]:'test:shared'},{
      registry:{get:key=>key==='test:shared'?{index:0}:undefined},rasterCacheBytes:0,
      villageProfile:namedVillageRules({12:'Forest',[plains]:'Plains'}),
    });
    const tile={seed:'5',dimension:'overworld',x:7,z:8,width:2,height:1,step:1};
    assert.deepEqual([...await provider.sampleBiomes(tile)],[0,0]);
    const villages=async q=>(await provider.predictStructures(q)).filter(p=>p.kind==='VILLAGE');
    assert.equal((await villages(villageAtOrigin)).length,1);
    assert.equal(generated,1);
    assert.equal((await villages({...villageAtOrigin,seed:'6'})).length,0);
    await provider.sampleBiomes({...tile,seed:'6'});
    assert.equal(generated,2);
  }
});

test('a structure can use an unmapped biome and the first map read still checks the entire cached chunk',async()=>{
  const raw=new Int32Array(256).fill(1);raw[255]=2;
  let generated=0;
  const palette=new Map([['test:a',{index:4}]]);
  const provider=createRwgProvider({configure(){},finalChunk(){generated++;return raw;}},profile,{1:'test:a',2:'test:b'},{
    registry:palette,villageProfile:namedVillageRules({1:'Plains'}),cacheLimit:1,rasterCacheBytes:0,
  });
  assert.ok((await provider.predictStructures(villageAtOrigin)).some(p=>p.kind==='VILLAGE'));
  raw.fill(55); // The engine can reuse its output buffer after the call.
  const tile={seed:'5',dimension:'overworld',x:0,z:0,width:1,height:1,step:1};
  await assert.rejects(provider.sampleBiomes(tile),/未登记的群系：2/);
  palette.set('test:b',{index:9});
  assert.deepEqual([...await provider.sampleBiomes(tile)],[4]);
  assert.deepEqual([...await provider.sampleBiomes({...tile,x:15,z:15})],[9]);
  assert.equal(generated,1);
  raw.fill(1);
  await provider.predictStructures({...villageAtOrigin,bounds:{minX:-28,minZ:4,maxX:-27,maxZ:5}});
  await provider.sampleBiomes(tile);
  assert.equal(generated,3,'a structure-only chunk uses the same eviction budget as a rendered chunk');
});

test('sparse exact sampling preserves quarter offsets and avoids whole-chunk generation',async()=>{
  const calls=[];
  const engine={configure(){},finalChunk(){throw new Error('whole chunk requested');},finalSamples(x,z,width,height,step){calls.push({x,z,width,height,step});return Int32Array.from({length:width*height},(_,i)=>((x+i%width*step)+3*(z+Math.floor(i/width)*step))&255);}};
  const p=createRwgProvider(engine,profile,Object.fromEntries(Array.from({length:256},(_,i)=>[i,String(i)])),{registry:{get:key=>({index:Number(key)})},yieldTask:async()=>{}});
  const q={seed:'9007199254740993',dimension:'overworld',x:-19,z:-23,width:65,height:3,step:4};
  const got=await p.sampleBiomes(q);
  assert.deepEqual([...got],Array.from({length:195},(_,i)=>((-17+i%65*4)+3*(-21+Math.floor(i/65)*4))&255));
  assert.ok(calls.every(c=>c.width<=32&&c.height===1));
  const count=calls.length;structuredClone(got,{transfer:[got.buffer]});assert.equal(got.byteLength,0);
  const repeat=await p.sampleBiomes(q);assert.equal(repeat.length,195);assert.equal(calls.length,count);
});

test('raster cache is byte bounded, invalidated on seed changes, and never caches cancelled strips',async()=>{
  let calls=0,clock=0,abort;
  const engine={configure(){},finalSamples(x,z,w,h){calls++;return new Int32Array(w*h).fill(1);}};
  const p=createRwgProvider(engine,profile,{1:'test:a'},{registry:{get:()=>({index:1})},rasterCacheBytes:4,now:()=>clock+=17,yieldTask:async()=>abort?.abort()});
  const q={seed:'0',dimension:'overworld',x:0,z:0,width:2,height:1,step:16};
  await p.sampleBiomes(q);await p.sampleBiomes(q);assert.equal(calls,1);
  await p.sampleBiomes({...q,x:16});await p.sampleBiomes(q);assert.equal(calls,3);
  await p.sampleBiomes({...q,seed:'1'});assert.equal(calls,4);
  abort=new AbortController();await assert.rejects(p.sampleBiomes({...q,x:100,width:65},{signal:abort.signal}),/CANCELLED/);
  const afterAbort=calls;abort=undefined;await p.sampleBiomes({...q,x:100,width:65});assert.equal(calls,afterAbort+3);
});
test("RWG quarter-resolution sampling uses Amidst's two-block centre offset",async()=>{
  const {provider}=setup();
  const result=await provider.sampleBiomes({dimension:"overworld",seed:"0",x:-3,z:-5,width:2,height:2,step:4});
  assert.deepEqual(Array.from(result),[-1-3*3,3-3*3,-1+3,3+3].map(v=>(v&255)+100));
});
test("RWG abort and bounds errors never produce a successful empty tile",async()=>{
  const {provider,calls}=setup(),controller=new AbortController();controller.abort();
  const q={dimension:"overworld",seed:"0",x:0,z:0,width:1,height:1,step:1};
  await assert.rejects(provider.sampleBiomes(q,{signal:controller.signal}),/CANCELLED/);
  assert.equal(calls.length,0);
  await assert.rejects(provider.sampleBiomes({...q,x:30000000}),/范围/);
});
test("RWG yields during a long request and accepts a new seed after cancellation",async()=>{
  let clock=0;const controller=new AbortController();
  const {provider,seeds}=setup({now:()=>clock+=17,yieldTask:async()=>controller.abort()});
  const q={dimension:"overworld",seed:"0",x:0,z:0,width:128,height:128,step:4};
  await assert.rejects(provider.sampleBiomes(q,{signal:controller.signal}),/CANCELLED/);
  const result=await provider.sampleBiomes({...q,seed:"1",width:1,height:1});
  assert.equal(result.length,1);assert.deepEqual(seeds,["0","1"]);
});
test("RWG village and biome requests share seed state without reusing another seed's chunks",async()=>{
  const seeds=[];let current;
  const engine={configure(seed){current=seed;seeds.push(seed);},finalChunk(){return new Int32Array(256).fill(1);},villageViable(){return current==="0";}};
  const provider=createRwgProvider(engine,profile,{1:"test:biome"},{registry:{get:()=>({index:1})}});
  const q={seed:"0",dimension:"overworld",bounds:{minX:-1000,minZ:-1000,maxX:1000,maxZ:1000},config:{mineshaftsEnabled:false}};
  const tile={seed:"0",dimension:"overworld",x:0,z:0,width:1,height:1,step:1};
  await provider.sampleBiomes(tile);
  assert.ok((await provider.predictStructures(q)).some(m=>m.kind==="VILLAGE"));
  assert.ok(!(await provider.predictStructures({...q,seed:"1"})).some(m=>m.kind==="VILLAGE"));
  await provider.sampleBiomes(tile);assert.deepEqual(seeds,["0","1","0"]);
});
test("RWG village bounds split without omissions or duplicates, and cancellation rejects",async()=>{
  const q={seed:"9007199254740993",dimension:"overworld",bounds:{minX:-1001,minZ:-997,maxX:1100,maxZ:1075},config:{mineshaftsEnabled:false}};
  const encode=values=>values.filter(m=>m.kind==="VILLAGE").map(m=>`${m.x},${m.z}`).sort();
  const full=encode(await rwgStructures(q,()=>true));assert.ok(full.length);
  const left=await rwgStructures({...q,bounds:{...q.bounds,maxX:-4}},()=>true);
  const right=await rwgStructures({...q,bounds:{...q.bounds,minX:-4}},()=>true);
  assert.deepEqual(encode([...left,...right]),full);
  const controller=new AbortController();controller.abort();
  await assert.rejects(rwgStructures(q,()=>true,{signal:controller.signal}),/CANCELLED/);
});
