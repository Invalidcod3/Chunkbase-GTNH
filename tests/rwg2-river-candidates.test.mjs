import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as engine from '../dist/packs/rwg2/selection.js';
const fixtures=JSON.parse(await readFile(new URL('./fixtures/rwg2-structures-reference.json',import.meta.url),'utf8'));

test('conservative river broad phase never removes a native junction search seed across signed seeds and world edges',()=>{
  let state=1949,rejected=0,retained=0;
  const next=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0;};
  for(const seed of ['0','-47','-863592958400900545','9007199254740993','-9223372036854775808','9223372036854775807']){
    engine.configure(seed);
    const points=[[0,0],[-1,-1],[1874998,-1874998],[-1874998,1874998]];
    for(let i=0;i<512;i++)points.push([next()%3000000-1500000,next()%3000000-1500000]);
    for(const [x,z] of points){
      const mask=engine.riverCandidateMask(x,z),maximum=engine.riverJunctionMaximum(x,z);
      assert.ok([0,1,3].includes(mask));
      if(!(mask&2)){assert.ok(maximum<Math.fround(.35),`${seed} / ${x},${z} / ${maximum}`);rejected++;}
      else retained++;
    }
  }
  assert.ok(rejected>1000);assert.ok(retained>10);
});

test('native verified river chamber centres survive broad-phase filtering, including the reported slow seed',()=>{
  const rivers=fixtures.chunks.filter(f=>f.landmarks[3]);
  assert.ok(rivers.some(f=>f.seed==='-863592958400900545'));
  for(const f of rivers){
    engine.configure(f.seed);
    assert.ok(engine.riverCandidateMask(...f.chunk)&2);
    assert.deepEqual([...engine.landmarkChunk(...f.chunk)],f.landmarks);
  }
});
