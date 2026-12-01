import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as engine from '../dist/packs/rwg2/selection.js';
import {createRwg2Structures,monumentCandidate} from '../dist/engine/rwg2-structures.js';
import {markerTypeKey} from '../dist/engine/catalog.js';
import {JavaRandom} from '../dist/engine/random.js';
const lava=['RWG2_NETHER_PORTAL','RWG2_LAVA_CAVE_GAME'],river=['RWG2_TWILIGHT_PORTAL','RWG2_RIVER_CHAMBER_GAME'];
const settings={decorations:true,loot:true,twilight:true,monuments:true};
const [x,z]=monumentCandidate('0',0,0),bounds={minX:x-8,minZ:z-8,maxX:x+8,maxZ:z+8};
const query={seed:'0',dimension:'overworld',bounds};
function fixture(){
  const parts=[];let biomes=0;
  const predict=createRwg2Structures({landmarkChunkParts(cx,cz,mask){parts.push(mask);return [1,x,z,1,x,z];}},settings,{24:'Deep Ocean'});
  return {parts,biomes:()=>biomes,run:excludedKinds=>predict({...query,excludedKinds},()=>{biomes++;return 24;})};
}
test('disabled RWG2 groups do no landmark or monument sampling on a cold cache',async()=>{
  for(const [excluded,expectedParts,expectedBiomes] of [
    [[...river,'OCEAN_MONUMENT'],[1],0],[[...lava,'OCEAN_MONUMENT'],[2],0],
    [[...lava,...river],[],306],[[...lava,...river,'OCEAN_MONUMENT'],[],0],
    [['LOOTGAMES_DUNGEON','RWG2_NETHER_PORTAL','RWG2_TWILIGHT_PORTAL','OCEAN_MONUMENT'],[],0],
  ]){
    const f=fixture();await f.run(excluded);assert.deepEqual(f.parts,expectedParts);assert.equal(f.biomes(),expectedBiomes);
  }
});
test('reopening groups fills only missing cached work and preserves full-query order and native choices',async()=>{
  const f=fixture();await f.run([...lava,...river]);
  await f.run([...lava,'OCEAN_MONUMENT']);await f.run([...river,'OCEAN_MONUMENT']);
  assert.deepEqual(f.parts,[2,1]);assert.equal(f.biomes(),306);
  const all=await f.run([]),fresh=await fixture().run([]);assert.deepEqual(all,fresh);
  await f.run([...lava,...river,'OCEAN_MONUMENT']);assert.deepEqual(await f.run([]),all);
  for(const m of all)assert.deepEqual(await f.run([markerTypeKey(m)]),all.filter(a=>markerTypeKey(a)!==markerTypeKey(m)));
  assert.deepEqual(f.parts,[2,1]);assert.equal(f.biomes(),306);
});
test('partly failed monument checks remain retryable and seed changes clear group completion',async()=>{
  const masks=[];let calls=0;
  const predict=createRwg2Structures({landmarkChunkParts(cx,cz,mask){masks.push(mask);return [0,0,0,0,0,0];}},settings,{24:'Deep Ocean'});
  await assert.rejects(predict(query,()=>{if(++calls===2)throw Error('interrupted');return 24;}),/interrupted/);
  assert.equal((await predict(query,()=>24)).length,1);assert.deepEqual(masks,[3,3]);
  await predict({...query,seed:'1',excludedKinds:['OCEAN_MONUMENT']},()=>assert.fail());assert.deepEqual(masks,[3,3,3]);
});
test('split native landmark entry points reproduce original-JAR verified full results',async()=>{
  const fixtures=JSON.parse(await readFile(new URL('./fixtures/rwg2-structures-reference.json',import.meta.url),'utf8'));
  for(const f of fixtures.chunks){
    engine.configure(f.seed);
    assert.deepEqual([...engine.landmarkChunkParts(...f.chunk,1)],[...f.landmarks.slice(0,3),0,0,0]);
    assert.deepEqual([...engine.landmarkChunkParts(...f.chunk,2)],[0,0,0,...f.landmarks.slice(3)]);
    assert.deepEqual([...engine.landmarkChunkParts(...f.chunk,0)],[0,0,0,0,0,0]);
    assert.deepEqual([...engine.landmarkChunkParts(...f.chunk,3)],f.landmarks);
  }
});

test('monuments make one placement draw per region and retain chunk order across the origin',async t=>{
  const nextInt=t.mock.method(JavaRandom.prototype,'nextInt');
  const expected=[[344,-376],[712,-344],[-472,-312],[-648,-200],[-808,136],[856,280],[344,296],[-296,344]];
  const area={minX:-1024,minZ:-512,maxX:1024,maxZ:512};
  for(const excludedKinds of [[...lava,...river],[]]){
    nextInt.mock.resetCalls();
    const predict=createRwg2Structures({landmarkChunkParts:()=>[0,0,0,0,0,0]},settings,{24:'Deep Ocean'});
    const result=await predict({...query,bounds:area,excludedKinds},()=>24);
    assert.deepEqual(result.map(m=>[m.x,m.z]),expected);
    assert.ok(nextInt.mock.callCount()<=4*8,'four bounded random values suffice for each of eight regions');
  }
});

test('clipped monument centers skip terrain reads and remain eligible in a later viewport',async()=>{
  for(const excludedKinds of [[...lava,...river],[]]){
    const predict=createRwg2Structures({landmarkChunkParts:()=>[0,0,0,0,0,0]},settings,{24:'Deep Ocean'});
    const q={...query,excludedKinds};
    assert.deepEqual(await predict({...q,bounds:{minX:345,minZ:296,maxX:346,maxZ:297}},()=>assert.fail('terrain outside viewport')),[]);
    assert.deepEqual((await predict(q,()=>24)).map(m=>[m.x,m.z]),[[344,296]]);
  }
});

test('a cancelled monument region scan can resume with the full ordered result',async()=>{
  const predict=createRwg2Structures({},settings,{24:'Deep Ocean'});
  const q={...query,bounds:{minX:0,minZ:0,maxX:1024,maxZ:512},excludedKinds:[...lava,...river]};
  const stop=new AbortController();let clock=0;
  await assert.rejects(predict(q,()=>24,{signal:stop.signal,now:()=>clock+=20,yieldTask:async()=>stop.abort()}),/CANCELLED/);
  assert.deepEqual((await predict(q,()=>24)).map(m=>[m.x,m.z]),[[856,280],[344,296]]);
});
