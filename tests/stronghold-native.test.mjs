import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {predictStructures} from '../dist/engine/native.js';
import {strongholdLocations} from '../dist/engine/navigation.js';
import {rwgStructures} from '../dist/engine/rwg-structures.js';
import {GpuCompute} from '../dist/engine/gpu-compute.js';

// Original Forge selector instructions, not a second hand-written ring formula.
const reference=JSON.parse(await readFile(new URL('./fixtures/stronghold-native-reference.json',import.meta.url)));
const bounds={minX:-2048,minZ:-2048,maxX:2048,maxZ:2048};
const query=seed=>({seed,dimension:'overworld',bounds,config:{mineshaftsEnabled:false,villagesEnabled:false}});
const coords=markers=>markers.filter(m=>m.kind==='STRONGHOLD').map(m=>[m.x,m.z]);

test('web stronghold origins match original Forge selector with captured RWG biome-search behavior',()=>{
  assert.equal(reference.cases.length,263);
  for(const {seed,centres} of reference.cases){
    const origins=centres.map(([x,z])=>[x-8,z-8]);
    assert.deepEqual(coords(predictStructures(query(seed))),origins,seed);
    assert.deepEqual(coords(strongholdLocations(seed)),origins,seed);
  }
});

test('RWG route and GPU coordinator preserve stronghold origins',async()=>{
  const q=query('5942749603128060499');
  const expected=[[-592,816],[-416,-944],[1104,112]];
  assert.deepEqual(coords(await rwgStructures(q,()=>{throw Error('Village disabled');})),expected);
  const gpu=new GpuCompute();
  assert.deepEqual(coords(await gpu.structures(q)),expected);
});

test('single-block and adjacent windows keep negative-coordinate strongholds exactly once',()=>{
  for(const {seed,centres} of reference.cases.slice(0,7)){
    const q=query(seed);
    for(const [cx,cz] of centres){
      const x=cx-8,z=cz-8;
      assert.deepEqual(coords(predictStructures({...q,bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}})),[[x,z]]);
      assert.deepEqual(coords(predictStructures({...q,bounds:{minX:x-1,minZ:z,maxX:x,maxZ:z+1}})),[]);
    }
    const left=coords(predictStructures({...q,bounds:{...bounds,maxX:0}}));
    const right=coords(predictStructures({...q,bounds:{...bounds,minX:0}}));
    assert.deepEqual([...left,...right].sort(),coords(predictStructures(q)).sort());
  }
});
