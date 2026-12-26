import test from 'node:test';
import assert from 'node:assert/strict';
import {createDungeonPredictor,packDungeonCandidateMask,dungeonCandidateMaterialAt} from '../dist/engine/dungeons.js';
import {createDungeonNeighbours,dungeonExclusionMask} from '../dist/engine/dungeon-neighbours.js';
import {JavaRandom} from '../dist/engine/random.js';
import {verifyAlphaDungeon} from '../dist/engine/dungeon/alpha.js';
const profile={undergroundLakes:false,undergroundLavaLakes:false},q={seed:'0',dimension:'overworld',bounds:{minX:-20,minZ:-20,maxX:20,maxZ:20}};

test('Alpha mountain geodes carve an opening and draw ore rolls only on replaced stone',()=>{
  const canyon=new Uint16Array(256).fill(49);
  const engine={finalChunk:()=>canyon,rawHeight:()=>180};
  const blocks=new Uint16Array(65536),stone=new Uint16Array(65536);
  const terrain={structureBlocks:(cx,cz)=>cx===0&&cz===0?blocks:stone};
  const profile={blocks:['minecraft:stone','minecraft:air','minecraft:grass'],generateCaves:true};
  const query={seed:'4686',bounds:{minX:8,minZ:8,maxX:24,maxZ:24}};
  const verify=()=>verifyAlphaDungeon(engine,terrain,profile,query);
  // The only opening is the hollow at (8,18,8). A solid shell draws 258 doubles.
  assert.deepEqual(verify().options.map(({x,y,z})=>[x,y,z]),[[15,17,14]]);
  assert.deepEqual(blocks,stone,'geode writes stay local to this population');
  const outerShell=(13*16+8)*256+18;
  blocks[outerShell]=1;
  assert.equal(verify().basis,'dungeonNoRoom','air on the ore shell skips one draw');
  blocks[outerShell]=2;
  assert.equal(verify().basis,'dungeonUnresolved','unverified block IDs keep the conservative result');
  assert.equal(verifyAlphaDungeon(engine,{},profile,query).basis,'dungeonUnresolved');
});

test('packed candidate masks preserve every queried cell and own their 8448 bytes',()=>{
  const raw=Uint8Array.from({length:65536},(_,i)=>
    ((i>>>12)*17+(i>>>8)*7+(i&255)*13+(i>>>3))%3);
  const packed=packDungeonCandidateMask(raw);
  assert.equal(packed.byteLength,8448);
  for(let x=0;x<16;x++)for(let z=0;z<16;z++)for(let y=0;y<=131;y++) {
    assert.equal(dungeonCandidateMaterialAt(packed,x-16,y,z+32),raw[(x*16+z)*256+y]);
  }
  raw.fill(2);
  assert.equal(dungeonCandidateMaterialAt(packed,0,0,0),0);
  for(const y of [-1,132,255])assert.equal(dungeonCandidateMaterialAt(packed,0,y,0),2);
});

test('candidate masks keep nonstandard provider bytes out of adjacent cells',()=>{
  // The previous Uint8 cache classified only bytes 0 and 1 as solid and air.
  const raw=new Int32Array(65536);
  raw.set([4,1,255,0,-1,257,256,2]);
  const packed=packDungeonCandidateMask(raw);
  assert.deepEqual(Array.from({length:8},(_,y)=>dungeonCandidateMaterialAt(packed,0,y,0)),[2,1,2,0,2,1,0,2]);
});

test('a ceiling at Y=131 and a doorway crossing Y=127/128 survive negative chunk boundaries',async()=>{
  // Seed 1082's first room in chunk (-1,-1) is centred at (-3,127,0).
  const query={...q,seed:'1082',bounds:{minX:-3,minZ:0,maxX:-2,maxZ:1}};
  const scan=roofMaterial=>{
    const engine={configure(){},mask(cx,cz){
      const raw=new Uint8Array(65536);
      function put(x,y,z,material) {
        if(Math.floor(x/16)===cx && Math.floor(z/16)===cz)
          raw[((x-cx*16)*16+z-cz*16)*256+y]=material;
      }
      put(1,127,0,1);
      put(1,128,0,1);
      put(1,131,-1,roofMaterial);
      return raw;
    }};
    return createDungeonPredictor(engine,profile,(x,z)=>x===-3 && z===0 ? 200 : 0)(query,[]);
  };
  assert.deepEqual((await scan(0)).map(({x,z,subtype})=>[x,z,subtype]),[[-3,0,'127']]);
  assert.deepEqual(await scan(2),[]);
});

test('nearby scans reuse only completed overlap and disregard visibility, including at the world edge',async()=>{
  const calls=[],points=[];
  for(let z=-320;z<=320;z+=16)for(let x=-320;x<=320;x+=16)points.push({kind:'VILLAGE',x,z});
  const inside=(p,b)=>p.x>=b.minX && p.x<b.maxX && p.z>=b.minZ && p.z<b.maxZ;
  let interrupt;
  const neighbours=createDungeonNeighbours(async query=>{
    calls.push(query.bounds);
    assert.equal(query.excludedKinds,undefined);
    if(calls.length===2)interrupt?.abort();
    return points.filter(p=>inside(p,query.bounds));
  });
  const first={...q,bounds:{minX:-80,minZ:-64,maxX:32,maxZ:64}};
  const next={...q,bounds:{minX:-48,minZ:-32,maxX:48,maxZ:96}};
  const collect=async(query,expectedArea)=>{
    calls.length=0;
    const actual=await neighbours(query);
    const b=query.bounds,expanded={minX:Math.max(-30000000,b.minX-144),minZ:Math.max(-30000000,b.minZ-144),
      maxX:Math.min(30000000,b.maxX+144),maxZ:Math.min(30000000,b.maxZ+144)};
    const order=a=>a.slice().sort((p,r)=>p.z-r.z || p.x-r.x);
    assert.deepEqual(order(actual),order(points.filter(p=>inside(p,expanded))));
    assert.equal(calls.reduce((total,b)=>total+(b.maxX-b.minX)*(b.maxZ-b.minZ),0),expectedArea);
  };
  await collect(first,400*416);
  await collect({...q,excludedKinds:['VILLAGE','MINESHAFT','STRONGHOLD']},0);
  interrupt=new AbortController();calls.length=0;
  await assert.rejects(neighbours(next,interrupt.signal),/CANCELLED/);
  interrupt=null;
  await collect(first,0);
  await collect(next,384*416-368*384);
  await collect({...next,seed:'1'},384*416);
  await collect({...next,seed:'1',config:{mineshaftsEnabled:false}},384*416);
  await collect({...next,seed:'1',config:{mineshaftsEnabled:false,villagesEnabled:false}},384*416);
  await collect({...q,bounds:{minX:-30000000,maxX:-29999999,minZ:29999999,maxZ:30000000}},145*145);
});

test('exclusion squares include eight source chunks in each direction and ignore unrelated markers',()=>{
  const structures=[{kind:'STRONGHOLD',x:-1,z:0},{kind:'VILLAGE',x:175,z:191},
    {kind:'MINESHAFT',x:128,z:-160},{kind:'AE2_METEORITE',x:-176,z:-144}];
  const mask=dungeonExclusionMask(structures,-18,-20,20,18);
  for(let z=-20;z<=18;z++)for(let x=-18;x<=20;x++){
    const expected=structures.slice(0,3).some(p=>Math.abs(x-Math.floor(p.x/16))<=8 && Math.abs(z-Math.floor(p.z/16))<=8);
    assert.equal(Boolean(mask[(z+20)*39+x+18]),expected);
  }
});
test('dungeon candidates require cave openings and skip nearby map structures before terrain work',async()=>{
  let calls=0;const engine={configure:()=>{},mask:()=>{calls++;return new Uint8Array(65536);}};
  const p=createDungeonPredictor(engine,profile,()=>128);
  assert.deepEqual(await p(q,[{kind:'VILLAGE',x:8,z:8}]),[]);assert.equal(calls,0);
  assert.deepEqual(await p(q,[]),[]);assert.ok(calls>0);
});
test('dungeon masks clear on seed changes and failed masks can be retried',async()=>{
  const seeds=[];let bad=true,calls=0;const engine={configure:s=>seeds.push(s),mask:()=>{calls++;return new Uint8Array(bad?1:65536);}};
  const p=createDungeonPredictor(engine,profile,()=>128);
  await assert.rejects(p(q,[]),/不完整/);bad=false;await p(q,[]);const before=calls;
  await p({...q,seed:'-17'},[]);assert.ok(calls>before);assert.deepEqual(seeds,['0','-17']);
  await assert.rejects(createDungeonPredictor(engine,profile,()=>NaN)(q,[]),/高度无效/);
});
test('disabled dungeon scans perform no work and active scans stop at cancellation',async()=>{
  let calls=0;const engine={configure:()=>calls++,mask:()=>new Uint8Array(65536)};
  const controller=new AbortController();let time=0;
  const p=createDungeonPredictor(engine,profile,()=>128,{now:()=>time+=20,yieldTask:async()=>controller.abort()});
  assert.deepEqual(await p({...q,excludedKinds:['VANILLA_SPAWNER_DUNGEON']},[]),[]);assert.equal(calls,0);
  await assert.rejects(p(q,[],{signal:controller.signal}),/CANCELLED/);
});

test('completed empty chunks survive mask eviction; exclusions are rechecked without caching them',async()=>{
  let heights=0,masks=0;
  const p=createDungeonPredictor({configure(){},mask(){masks++;return new Uint8Array(65536);}},profile,()=>{heights++;return 128;},{cacheLimit:1,yieldTask:async()=>{}});
  await p(q,[{kind:'VILLAGE',x:0,z:0}]);assert.equal(heights,0);
  await p(q,[]);const before=[heights,masks];assert.ok(heights>0&&masks>1);
  await p(q,[]);assert.deepEqual([heights,masks],before);
  await p({...q,seed:'1'},[]);assert.ok(heights>before[0]&&masks>before[1]);
});

test('cached positive chunks retain out-of-view successes, protect records, and obey changed exclusions',async()=>{
  const random=new JavaRandom('0'),x=random.nextInt(16)+8,y=random.nextInt(128),z=random.nextInt(16)+8,rx=random.nextInt(2)+2;
  const airX=x-rx-1,airZ=z;
  let heights=0;
  const engine={configure(){},mask(cx,cz){
    const a=new Uint8Array(65536);
    if(Math.floor(airX/16)===cx&&Math.floor(airZ/16)===cz){const i=((airX-cx*16)*16+airZ-cz*16)*256+y;a[i]=a[i+1]=1;}
    return a;
  }};
  const p=createDungeonPredictor(engine,profile,()=>{heights++;return 200;},{yieldTask:async()=>{}});
  const full={...q,bounds:{minX:8,minZ:8,maxX:24,maxZ:24}};
  // The left query checks source chunk 0 but clips out its first success.
  await p({...full,bounds:{...full.bounds,maxX:x}},[]);
  const first=await p(full,[]);assert.ok(first.some(m=>m.x===x&&m.z===z&&m.subtype===String(y)));
  const expected=structuredClone(first),before=heights;first[0].x=99999;
  assert.deepEqual(await p(full,[]),expected);assert.equal(heights,before);
  assert.deepEqual(await p(full,[{kind:'VILLAGE',x:0,z:0}]),[]);
  assert.deepEqual(await p(full,[]),expected);assert.equal(heights,before);
});

test('result cache is bounded and cancelled partial chunks are retried',async()=>{
  let heights=0,controller=new AbortController(),cancel=true;
  const p=createDungeonPredictor({configure(){},mask:()=>new Uint8Array(65536)},profile,()=>{heights++;if(cancel)controller.abort();return 128;},{cacheLimit:1,resultCacheLimit:1,yieldTask:async()=>{}});
  await assert.rejects(p(q,[],{signal:controller.signal}),/CANCELLED/);
  const failed=heights;cancel=false;controller=new AbortController();await p(q,[],{signal:controller.signal});assert.ok(heights>failed);
  const before=heights;await p(q,[]);assert.ok(heights>before);
  assert.throws(()=>createDungeonPredictor({},profile,()=>128,{resultCacheLimit:-1}),/缓存配置/);
});

test('leaving releases cave masks and keeps at most the latest 1024 completed chunks',async()=>{
  let masks=0,heights=0;
  const engine={configure(){},mask(){masks++;return new Uint8Array(65536);}};
  const single=cx=>({...q,bounds:{minX:cx*16+23,minZ:23,maxX:cx*16+24,maxZ:24}});
  const uncached=createDungeonPredictor(engine,profile,()=>200,{resultCacheLimit:0});
  const first=await uncached(single(0),[]),warmed=masks;
  assert.ok(warmed>0);
  assert.deepEqual(await uncached(single(0),[]),first);assert.equal(masks,warmed);
  uncached.releaseCaches();
  assert.deepEqual(await uncached(single(0),[]),first);assert.equal(masks,warmed*2);

  const scan=createDungeonPredictor(engine,profile,()=>{heights++;return 0;});
  for(let cx=0;cx<1025;cx++)await scan(single(cx),[]);
  const work=heights;
  await scan(single(0),[]); // Refresh this oldest entry before applying the limit.
  scan.releaseCaches();
  await scan(single(0),[]);await scan(single(1024),[]);
  assert.equal(heights,work);
  await scan(single(1),[]);assert.ok(heights>work);
  const after=heights;
  await scan({...single(0),seed:'1'},[]);assert.ok(heights>after);
});
