import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {verifyMapPoint} from '../dist/engine/point-verification.js';
import {collectDungeonView} from '../dist/engine/dungeon-query.js';
import {createStructureRegionCache} from '../dist/structure-region-cache.js';
import {requestMapData} from '../dist/map-request.js';
import {registerPackBiomes} from '../dist/engine/packs.js';
import {biomeRegistry} from '../dist/engine/biome-registry.js';
import {createProvider} from '../dist/packs/rwg2-209/factory.js';
import {verifyDungeon,verifyRwg206Dungeon} from '../dist/engine/dungeon/verify.js';
import {mineshaftsForPoint} from '../dist/engine/dungeon/mineshaft-layout.js';
import {replayMine} from '../dist/engine/dungeon/mineshaft-population.js';
import {JavaRandom} from '../dist/engine/random.js';
import * as engine from '../dist/packs/rwg2-209/selection.js';
import * as engine206 from '../dist/packs/rwg2/selection.js';
import {createProvider as create206} from '../dist/packs/rwg2/factory.js';

const profile=JSON.parse(await readFile(new URL('../dist/packs/rwg2-209/profile.json',import.meta.url)));
const {packs}=JSON.parse(await readFile(new URL('../dist/packs/registry.json',import.meta.url)));
for(const pack of packs)registerPackBiomes(pack);
const kind='VANILLA_SPAWNER_DUNGEON',world={dimension:'overworld',seed:'5'};
const provider=createProvider(engine,profile);
const request=(_action,q,options)=>provider.verifyStructurePoint(q,options);

test('right-click verification can move a map candidate and preserves unknown water timing per block',async()=>{
  const withoutMines={...world,config:{mineshaftsEnabled:false}};
  const shifted=await verifyMapPoint(request,withoutMines,{kind,x:0,y:37,z:-151,subtype:'37'},'STRUCTURE');
  assert.deepEqual(shifted.options.map(p=>[p.x,p.y,p.z]),[[1,11,-146]]);
  assert.deepEqual(shifted.chests,[{x:0,y:11,z:-144,retained:true},{x:2,y:11,z:-144,retained:true}]);
  // The native seed-5 report has no room in this source with mines enabled.
  assert.deepEqual(await verifyMapPoint(request,world,{kind,x:0,y:37,z:-151},'STRUCTURE'),{basis:'dungeonNoRoom',options:[null]});
  const wet=await verifyMapPoint(request,world,{kind,x:-50,y:23,z:183,subtype:'23'},'STRUCTURE');
  assert.equal(wet.basis,'dungeonWater');
  assert.equal(wet.options.length,2);
  assert.equal(wet.options[1],null);
  assert.deepEqual(wet.chests,[{x:-48,y:23,z:186,retained:null},{x:-49,y:23,z:180,retained:true}]);
  assert.deepEqual(wet,verifyDungeon({...engine,dungeonPointChunk:undefined},{
    ...world,bounds:{minX:-56,minZ:168,maxX:-40,maxZ:184}}));
  const tile={seed:'42',dimension:'overworld',x:0,z:0,step:1,width:1,height:1};
  const biome=await provider.sampleBiomes(tile);
  assert.deepEqual(await verifyMapPoint(request,world,{kind,x:-50,y:23,z:183,subtype:'23'},'STRUCTURE'),wet);
  assert.deepEqual(await provider.sampleBiomes(tile),biome);
});

test('distinguishes unresolved pre-population from eight failed attempts, and rejects cancelled requests',async()=>{
  const incomplete={finalChunk(){return new Int32Array(256).fill(-1);}};
  const result=await verifyMapPoint((_action,q)=>verifyDungeon(incomplete,q),world,{kind,x:8,z:8},'STRUCTURE');
  assert.deepEqual(result,{basis:'dungeonUnresolved',options:[]});
  const missed=await verifyMapPoint(request,world,{kind,x:8,z:8},'STRUCTURE');
  assert.deepEqual(missed,{basis:'dungeonNoRoom',options:[null]});
  const controller=new AbortController();controller.abort();
  await assert.rejects(verifyMapPoint(request,world,{kind,x:8,z:8},'STRUCTURE',controller.signal),/CANCELLED/);
});

test('2.9.1 right-click replays the mine before the seventh dungeon attempt',async()=>{
  const marker={kind,x:248,z:-56};
  const verify=config=>verifyMapPoint(request,{...world,config},marker,'STRUCTURE');
  assert.deepEqual(await verify({mineshaftsEnabled:false}),{basis:'dungeonNoRoom',options:[null]});
  assert.deepEqual(await verify({mineshaftFastRandom:false}),{basis:'dungeonNoRoom',options:[null]});
  const room=await verify({});
  assert.deepEqual(room.options.map(p=>[p.x,p.y,p.z]),[[252,18,-56]]);
  assert.deepEqual(room.chests.map(p=>[p.x,p.y,p.z]),[[252,18,-59],[255,18,-58]]);
});

test('seed 5 mine corridor consumes the native population RNG prefix',()=>{
  const pieces=mineshaftsForPoint('5',15,-4).get('15,-4');
  const random=new JavaRandom(0);
  // MapGenMineshaft.before / .after from the native seed-5 population trace.
  random.state=36847579359073n;
  const terrain=replayMine(pieces,random,()=>0,15,-4);
  assert.ok(terrain);
  assert.equal(random.state,2816254957957n);
  assert.equal(terrain(264,20,-52),0,'writes stay inside the 248..263 source window');
});

test('mineshaft stairs descend from the entrance in either direction without advancing the RNG',()=>{
  const heights=[5,5,4,3,2,1,1,0,0];
  for (const alongX of [true,false]) for (const reversed of [true,false]) {
    const path={stairs:true,x:8,y:20,z:8,alongX,reversed};
    const random=new JavaRandom(9), state=random.state;
    const terrain=replayMine({paths:[path]},random,()=>0,0,0);
    for (let i=0;i<9;i++) {
      const pos=reversed?8-i:i, x=8+(alongX?pos:1), z=8+(alongX?1:pos);
      assert.equal(terrain(x,20+heights[i]-1,z),0);
      assert.equal(terrain(x,20+heights[i],z),1);
    }
    assert.equal(random.state,state);
  }
});

test('deferred landmark chunks complete correctly after interleaved base terrain reads',()=>{
  engine.configure('0');
  const readers=[];
  for(const [x,z] of [[1028,-7504],[-14416,1840],[0,0],[-17,3]]) {
    const cx=x>>4,cz=z>>4,chunk=engine.dungeonPointChunk(cx,cz),expected=engine.mask(cx,cz);
    if(readers.length<2)assert.equal(chunk.sample(x,255,z),undefined);
    for(let i=0;i<65536;i+=31) {
      const material=chunk.sample(cx*16+(i>>12),i&255,cz*16+((i>>8)&15));
      if(material!==undefined)assert.equal(material,expected[i]);
    }
    readers.push({chunk,expected});
  }
  for(const {chunk,expected} of readers.reverse())assert.deepEqual(Buffer.from(chunk.complete()),Buffer.from(expected));
});

test('2.9.0 replays the saved spawner and both chest positions through the map provider',async()=>{
  const data=JSON.parse(await readFile(new URL('../dist/packs/rwg2/profile.json',import.meta.url)));
  const legacy=create206(engine206,data), world={dimension:'overworld',seed:'507979294425692645'};
  const point={kind,x:-99,y:84,z:-189,subtype:'84'};
  const result=await verifyMapPoint((_action,q,options)=>legacy.verifyStructurePoint(q,options),world,point,'STRUCTURE');
  assert.equal(result.basis,'dungeonWater');
  const {x,y,z}=result.options[0];
  assert.deepEqual([x,y,z],[-99,84,-189]);
  assert.deepEqual(result.chests.map(p=>[p.x,p.y,p.z]).sort(),[[-101,84,-188],[-97,84,-190]].sort());
  assert.deepEqual(result,verifyRwg206Dungeon({...engine206,dungeonPointChunk:undefined},{
    ...world,bounds:{minX:-104,maxX:-88,minZ:-200,maxZ:-184}}));
  engine206.configure('0');
  assert.equal(engine206.dungeonLakeIsLava(1028,-7504),true);
  assert.equal(engine206.dungeonLakeIsLava(0,0),false);
});

test('2.9.0 point sampling preserves full replay across five saved worlds',async()=>{
  const saves=JSON.parse(await readFile(new URL('fixtures/dungeon-rooms-290.json',import.meta.url)));
  const full={...engine206,dungeonPointChunk:undefined};
  let centers=0,chests=0;
  for(const {seed,rooms} of saves) {
    engine206.configure(seed);
    for(const room of rooms) {
      const [x,y,z]=room.center;
      const minX=((x-8)>>4)*16+8,minZ=((z-8)>>4)*16+8;
      const q={seed,bounds:{minX,minZ,maxX:minX+16,maxZ:minZ+16}};
      const result=verifyRwg206Dungeon(engine206,q);
      assert.deepEqual(result,verifyRwg206Dungeon(full,q),JSON.stringify([seed,x,y,z]));
      const point=result.options[0];
      if(point?.x!==x || point.y!==y || point.z!==z)continue;
      centers++;
      chests+=room.chests.filter(([cx,cy,cz])=>result.chests.some(c=>c.x===cx&&c.y===cy&&c.z===cz)).length;
    }
  }
  assert.ok(centers>=42 && chests>=66,`Matched ${centers} centers and ${chests} chests`);
});

test('2.9.0 mine replay restores three saved rooms and marks unsupported population unresolved',async()=>{
  const data=JSON.parse(await readFile(new URL('../dist/packs/rwg2/profile.json',import.meta.url)));
  const legacy=create206(engine206,data);
  const request=(_action,q,opts)=>legacy.verifyStructurePoint(q,opts);
  const seed='-4572384325059498394';
  const verify=(seed,x,z,config)=>verifyMapPoint(request,{dimension:'overworld',seed,config},{kind,x,z},'STRUCTURE');
  for(const [center,chests,retained] of [
    [[-497,64,79],[[-498,64,81],[-500,64,80]],true],
    [[-479,59,99],[[-477,59,100],[-481,59,98]],true],
    [[-475,50,143],[[-476,50,140]],null],
  ]) {
    const [x,,z]=center;
    const room=await verify(seed,x,z);
    assert.deepEqual(room.options.map(p=>p && [p.x,p.y,p.z]),retained ? [center] : [center,null]);
    assert.deepEqual(room.chests.map(p=>[p.x,p.y,p.z]),chests);
    assert.ok(room.chests.every(p=>p.retained===retained));
    assert.deepEqual(await verify(seed,x,z,{mineshaftsEnabled:false}),{basis:'dungeonNoRoom',options:[null]});
  }
  for(const [world,cx,cz] of [[seed,-28,3],[seed,-31,7],['6892364940685467910',-4,-6]]) {
    assert.deepEqual(await verify(world,cx*16+8,cz*16+8),{basis:'dungeonUnresolved',options:[]});
  }
});

for(const [pack,create,terrain,missingExport,bounds,fastRandom] of [
  ['rwg2',create206,engine206,'mask',{minX:-8,minZ:-168,maxX:24,maxZ:-136},false],
  ['rwg2',create206,engine206,'mask',{minX:-104,minZ:-280,maxX:-72,maxZ:-248},true],
  ['rwg2-209',createProvider,engine,'rawHeight',{minX:248,minZ:-56,maxX:264,maxZ:-40},true],
]){
  test(`${pack} (fastRandom=${fastRandom}) shares dungeon terrain across cancellation and seed changes, matching the dedicated replay`,async()=>{
    const dir=new URL('../dist/packs/'+pack+'/',import.meta.url);
    const config=JSON.parse(await readFile(new URL('profile.json',dir)));
    const fixtures=JSON.parse(await readFile(new URL('fixtures/'+pack+'-reference.json',import.meta.url)));
    const grid=fixtures.find(row=>row.seed==='9007199254740993');
    const tile={...world,seed:grid.seed,x:grid.chunk[0]*16,z:grid.chunk[1]*16,step:1,width:16,height:16};
    const expectedBiomes=grid.ids.map(id=>biomeRegistry.get(config.keys[id]).index);
    const scan={...world,structureGroup:'dungeons',bounds,config:{mineshaftFastRandom:fastRandom}};
    const point={kind,x:0,y:37,z:-151,subtype:'37'};

    // Exercise the external-pack fallback when either of the required exports is missing.
    const dedicated=create({...terrain,[missingExport]:undefined},config,new URL('selection.js',dir));
    const expected=await dedicated.predictStructures(scan);
    assert.ok(expected.length>0);
    if(!fastRandom) {
      // The original positive control is inside the calibrated mine's exclusion at (56,-152).
      assert.deepEqual(expected.map(m=>[m.x,m.y,m.z]),[[0,37,-151]]);
      assert.deepEqual(await dedicated.predictStructures({...scan,config:{}}),[]);
    }
    const expectedOther=await dedicated.predictStructures({...scan,seed:tile.seed});
    const verify=p=>verifyMapPoint((_action,q,opts)=>p.verifyStructurePoint(q,opts),world,point,'STRUCTURE');
    const reference=create(terrain,config);
    const expectedPoint=await verify(reference);
    const expectedSpawn=await reference.predictSpawn(world);

    const controller=new AbortController(), seeds=[];
    let reads=0;
    const shared=create({...terrain,
      configure(seed){seeds.push(seed);terrain.configure(seed);},
      mask(cx,cz){
        const values=terrain.mask(cx,cz);
        if(++reads===1)controller.abort();
        return values;
      },
    },config);
    await assert.rejects(shared.predictStructures(scan,{signal:controller.signal}),/CANCELLED/);
    assert.deepEqual([...await shared.sampleBiomes(tile)],expectedBiomes);
    assert.deepEqual(await shared.predictStructures(scan),expected);
    assert.deepEqual(await verify(shared),expectedPoint);
    assert.deepEqual(await shared.predictSpawn(world),expectedSpawn);
    assert.deepEqual(await shared.predictStructures({...scan,seed:tile.seed}),expectedOther);
    assert.deepEqual([...await shared.sampleBiomes(tile)],expectedBiomes);
    assert.deepEqual(seeds,[world.seed,tile.seed,world.seed,tile.seed]);
  });
}

test('area replay caches the first center before clipping and respects the world mine setting',async()=>{
  let reads=0;
  const map=createProvider({...engine,mask(cx,cz){reads++;return engine.mask(cx,cz);}},profile);
  const q={...world,structureGroup:'dungeons',bounds:{minX:248,minZ:-56,maxX:252,maxZ:-40}};
  assert.deepEqual(await map.predictStructures({...q,excludedKinds:[kind]}),[]);
  assert.equal(reads,0);
  assert.deepEqual(await map.predictStructures(q),[]);
  const firstReads=reads;
  assert.ok(firstReads>0);
  const adjacent={...q,bounds:{...q.bounds,minX:252,maxX:253}};
  const expected=[{kind,subtype:'18',x:252,y:18,z:-56,source:'Minecraft / RWG2',certainty:'POSSIBLE'}];
  assert.deepEqual(await map.predictStructures(adjacent),expected);
  map.releaseCaches();
  assert.deepEqual(await map.predictStructures(adjacent),expected);
  assert.equal(reads,firstReads);
  assert.deepEqual(await map.predictStructures({...adjacent,config:{mineshaftFastRandom:false}}),[]);
  assert.deepEqual(await map.predictStructures(adjacent),expected);
  assert.deepEqual(await map.predictStructures({...adjacent,config:{mineshaftsEnabled:false}}),[]);
  assert.deepEqual(await map.predictStructures(adjacent),expected);
  const pointOnly=createProvider({...engine,mask:null},profile);
  assert.deepEqual(await pointOnly.predictStructures(adjacent),expected);
});

test('a fresh worker reuses completed positive and negative sources before clipping a shifted view',async()=>{
  const config={overworldGenerator:'rwg2-smooth-291'};
  const cold=createProvider(engine,profile);
  const replacement=createProvider({...engine,finalChunk:assert.fail,mask:assert.fail},profile);
  let calls=0;
  const context={
    config,view:{filtered:new Set()},regionWorldRevision:1,structureRegions:createStructureRegionCache(),
    workerClient:{request:(_,q,opts)=>(++calls===1?cold:replacement).predictStructures(q,opts)},
  };
  const scan=(minX,maxX)=>collectDungeonView(
    (action,q,opts)=>requestMapData(action,q,{...opts,viewportStructure:true},context),
    {...world,bounds:{minX,minZ:-56,maxX,maxZ:-40}},{concurrency:2});
  const first=await scan(216,252);
  assert.ok(first.items.every(m=>m.x<252));
  // The first scan covered the source of (252,18,-56) but excluded its centre.
  const next=await scan(232,253);
  assert.equal(calls,2);
  assert.deepEqual(next.items,[{kind,subtype:'18',x:252,y:18,z:-56,source:'Minecraft / RWG2',certainty:'POSSIBLE'}]);
  assert.deepEqual((await scan(232,252)).items,[]);
  assert.equal(calls,2);
});
