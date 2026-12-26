import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {predictStructures} from '../dist/engine/native.js';
import {validateConfig} from '../dist/engine/config.js';
import {createDungeonNeighbours} from '../dist/engine/dungeon-neighbours.js';
import {verifyMapPoint} from '../dist/engine/point-verification.js';
import {kinds} from '../dist/engine/catalog.js';
import {exportFixture} from './helpers/map-exports.mjs';

const read = async file => JSON.parse(await readFile(new URL(file,import.meta.url)));
const excludedKinds = Object.keys(kinds).filter(k=>k!=='MINESHAFT');
const query = {seed:'-47',dimension:'overworld',excludedKinds,
  bounds:{minX:0,minZ:-1024,maxX:1024,maxZ:1024}};
const starts = q => predictStructures(q).map(m=>[(m.x-8)/16,(m.z-8)/16]);

// 18 generated GTNH 2.9.1 saves, RWG2 2.0.9, Hodgepodge 2.7.226.
// Half-open chunk bounds cover allocated chunks plus the 8-chunk MapGenBase
// search radius. Expected starts are the union of Mineshaft.dat entries with pieces.
test('calibrated mineshafts match the saved start index across 89,517 chunks',async()=>{
  const samples=await read('./fixtures/mineshaft-starts-291.json');
  const config=validateConfig({schemaVersion:2});
  let chunks=0,count=0;
  for(const {seed,bounds,starts:expected} of samples) {
    const actual=[];
    for(const [x,z,right,end] of bounds) {
      chunks+=(right-x)*(end-z);
      actual.push(...starts({...query,seed,config,bounds:{minX:x*16,minZ:z*16,maxX:right*16,maxZ:end*16}}));
    }
    assert.deepEqual(actual.sort((a,b)=>a[1]-b[1]||a[0]-b[0]),expected,seed);
    count+=actual.length;
  }
  assert.equal(chunks,89517);
  assert.equal(count,214);
});

test('GTNH modes, explicit fastRandom overrides and dungeon exclusions use the same starts',async()=>{
  const legacy=starts(query);
  assert.ok(legacy.some(([x,z])=>x===61&&z===-37));
  const nearby=createDungeonNeighbours(async q=>predictStructures(q));
  for(const overworldGenerator of ['rwg2-smooth-291','rwg2-smooth','rwg-alpha']) {
    const config=validateConfig({schemaVersion:2,overworldGenerator});
    const q={...query,config};
    const correct=starts(q);
    assert.ok(correct.some(([x,z])=>x===27&&z===15));
    assert.ok(!correct.some(([x,z])=>x===61&&z===-37));
    assert.deepEqual(starts({...q,config:{...config,mineshaftsEnabled:false}}),[]);
    assert.deepEqual(starts({...q,excludedKinds:[...excludedKinds,'MINESHAFT']}),[]);
    const vanilla=validateConfig({...config,mineshaftFastRandom:false});
    assert.deepEqual(starts({...q,config:vanilla}),legacy);
    for(const settings of [config,vanilla,config]) {
      const markers=await nearby({...q,config:settings,excludedKinds:['MINESHAFT']});
      assert.equal(markers.some(m=>m.kind==='MINESHAFT'&&m.x===440&&m.z===248),settings===config);
    }
  }
  assert.throws(()=>validateConfig({schemaVersion:2,mineshaftFastRandom:'false'}));
});

test('both Smooth packs agree on the preview, full scan, right-click result and export',async()=>{
  for(const pack of ['rwg2-209','rwg2']) {
    const {createProvider}=await import('../dist/packs/'+pack+'/factory.js');
    const engine=await import('../dist/packs/'+pack+'/selection.js');
    const provider=createProvider(engine,await read('../dist/packs/'+pack+'/profile.json'));
    const request=async(a,q,o)=>await provider.verifyStructurePoint(q,o)??provider[a](q,o);
    const preview=await provider.predictStructures({...query,structureGroup:'seed'});
    assert.deepEqual(await provider.predictStructures(query),preview);
    const mine=preview.find(m=>m.x===440&&m.z===248);
    assert.equal(mine?.kind,'MINESHAFT');
    const world={seed:query.seed,dimension:'overworld'};
    assert.deepEqual(await verifyMapPoint(request,world,mine,'STRUCTURE'),{basis:'seed',options:[mine]});
    assert.deepEqual(await verifyMapPoint(request,world,{...mine,x:984,z:-584},'STRUCTURE'),{basis:'seed',options:[null]});

    const f=exportFixture({...query,request:(a,q,o)=>provider[a](q,o)});
    f.world.config=validateConfig({schemaVersion:2,overworldGenerator:pack==='rwg2'?'rwg2-smooth':'rwg2-smooth-291'});
    f.view.filtered=new Set(excludedKinds);
    await f.$('export-json').onclick();
    assert.deepEqual(JSON.parse(f.downloads[0].content).structures,preview);
  }
});
