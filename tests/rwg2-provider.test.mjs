import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as engine from '../dist/packs/rwg2/selection.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';
import {BiomeRegistry} from '../dist/engine/biome-registry.js';

const read=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),'utf8'));
const fixtures=await read('./fixtures/rwg2-reference.json');
const descriptor=(await read('../dist/packs/registry.json')).packs.find(p=>p.id==='rwg2-smooth-2.0.6');
const profile=await read('../dist/packs/rwg2/profile.json');
const provenance=await read('../dist/packs/rwg2/provenance.json');

test('RWG2 optimized browser terrain matches full JVM replay at coasts, volcanoes, lava vents and large signed seeds',()=>{
  let seed;const observed=new Set();
  for(const fixture of fixtures){
    if(seed!==fixture.seed){seed=fixture.seed;engine.configure(seed);}
    const actual=Array.from(engine.finalChunk(...fixture.chunk));
    assert.deepEqual(actual,fixture.ids,`${seed} @ ${fixture.chunk}`);
    for(const id of actual){assert.ok(profile.keys[id],`unregistered biome ${id}`);observed.add(id);}
  }
  assert.ok(fixtures.length>=100);assert.ok([...observed].some(id=>id>=300));assert.ok(observed.has(137),'lava cave marker exercised');
});

test('served RWG2 engine and independent full-replay fixtures match their provenance hashes',async()=>{
  const hash=async name=>createHash('sha256').update(await readFile(new URL(name,import.meta.url))).digest('hex');
  assert.equal(await hash('../dist/packs/rwg2/selection.js'),provenance.engineSha256);
  assert.equal(await hash('./fixtures/rwg2-reference.json'),provenance.referenceSha256);
});

test('RWG2 sparse final grids match full JVM replay at every offset, including negative chunks and seed resets',()=>{
  let seed;
  for(const f of fixtures){
    if(seed!==f.seed){seed=f.seed;engine.configure(seed);}
    // Exercise sparse results before any dense cache entry, including 4x4
    // cell centres and offsets not aligned to the native generator's stride.
    for(const step of [16,8,4,2])for(const [ox,oz] of [[0,0],[step-1,1%step],[2%step,2%step]]){
      const width=16/step,actual=engine.finalSamples(f.chunk[0]*16+ox,f.chunk[1]*16+oz,width,width,step);
      const expected=Array.from({length:width*width},(_,i)=>f.ids[(Math.floor(i/width)*step+oz)*16+i%width*step+ox]);
      assert.deepEqual([...actual],expected,`${seed} / ${f.chunk} / ${step},${ox},${oz}`);
    }
    const exposed=engine.finalChunk(...f.chunk);exposed.fill(-1);
    assert.deepEqual([...engine.finalChunk(...f.chunk)],f.ids,'cached result ownership');
  }
});

test('sparse interpolation dependency plans preserve every offset and mixed-biome boundary',()=>{
  const selected=fixtures.filter(f=>new Set(f.ids).size>1).slice(0,5);assert.equal(selected.length,5);
  for(const f of selected){
    engine.configure(f.seed);
    for(const step of [16,8,4,2,1])for(let oz=0;oz<step;oz++)for(let ox=0;ox<step;ox++){
      const width=16/step,actual=engine.finalSamples(f.chunk[0]*16+ox,f.chunk[1]*16+oz,width,width,step);
      assert.deepEqual([...actual],Array.from({length:width*width},(_,i)=>f.ids[(Math.floor(i/width)*step+oz)*16+i%width*step+ox]));
    }
  }
});

test('both Smooth engines retain sparse grids across other offsets, chunks and full replays',async()=>{
  for(const pack of ['rwg2','rwg2-209']){
    const terrain=await import('../dist/packs/'+pack+'/selection.js');
    const reference=await read('./fixtures/'+pack+'-reference.json');
    const chunks=reference.filter(f=>f.seed==='0' && new Set(f.ids).size>1).slice(0,6);
    terrain.configure('0');
    function check(f,step,ox,oz){
      const width=16/step;
      const actual=terrain.finalSamples(f.chunk[0]*16+ox,f.chunk[1]*16+oz,width,width,step);
      const expected=Array.from({length:width*width},(_,i)=>f.ids[(Math.floor(i/width)*step+oz)*16+(i%width)*step+ox]);
      assert.deepEqual([...actual],expected);
      actual.fill(-1); // The caller owns the returned grid, including a single sample.
    }
    for(const step of [16,8,4,2]){
      for(const f of chunks){
        check(f,step,step-1,0);
        check(f,step,0,step-1);
      }
    }
    for(const f of chunks.reverse()){
      check(f,8,7,0);
      assert.deepEqual([...terrain.finalChunk(...f.chunk)],f.ids);
      check(f,8,7,0);
    }
  }
});

test('RWG2 initial previews use native manager selection without contaminating exact raster caches',async()=>{
  const registry=new BiomeRegistry();for(const b of descriptor.biomes)registry.register(b);
  const provider=createRwgProvider(engine,{noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},profile.keys,{registry,yieldTask:async()=>{}});
  const q={seed:'0',dimension:'overworld',x:0,z:0,width:8,height:8,step:8};
  const preview=await provider.sampleBiomes({...q,preview:true});
  const expected=engine.previewSamples(0,0,8,8,8);
  assert.deepEqual([...preview].map(id=>registry.at(id).key),[...expected].map(id=>profile.keys[id]));
  const exact=await provider.sampleBiomes(q);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const x=col*8,z=row*8,chunk=engine.finalChunk(x>>4,z>>4);
    assert.equal(registry.at(exact[row*8+col]).key,profile.keys[chunk[(z%16)*16+x%16]]);
  }
  assert.deepEqual(await provider.sampleBiomes({...q,preview:true}),preview);
  assert.deepEqual(await provider.sampleBiomes(q),exact);
});

test('RWG2 provider preserves extended IDs, quarter-cell centres, cached buffer ownership and seed invalidation',async()=>{
  const registry=new BiomeRegistry();for(const b of descriptor.biomes)registry.register(b);
  const provider=createRwgProvider(engine,{noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},profile.keys,{registry,villageProfile:profile.villages,yieldTask:async()=>{}});
  const q={seed:'0',dimension:'overworld',x:-16,z:32,width:4,height:4,step:4};
  const sample=await provider.sampleBiomes(q);
  engine.configure('0');const raw=engine.finalChunk(-1,2);
  for(let z=0;z<4;z++)for(let x=0;x<4;x++)assert.equal(registry.at(sample[z*4+x]).key,profile.keys[raw[(z*4+2)*16+x*4+2]]);
  sample.fill(65535);assert.ok((await provider.sampleBiomes(q)).every(x=>x<65535));
  await provider.sampleBiomes({...q,seed:'-47'});
  const back=await provider.sampleBiomes(q);assert.ok(back.every(x=>x<65535));
  await assert.rejects(provider.sampleBiomes(q,{signal:AbortSignal.abort()}),/CANCELLED/);
  await assert.rejects(provider.sampleBiomes({...q,dimension:'end'}),/有效范围/);
});
