import test from 'node:test';
import {exportFixture} from './helpers/map-exports.mjs';
import assert from 'node:assert/strict';
import {collectStructureView} from '../dist/engine/structure-query.js';
import {DUNGEON_KIND} from '../dist/engine/dungeon-query.js';
import {testViewportScan} from './helpers/viewport-scan.mjs';

const structureQuery = bounds => ({seed:'0', dimension:'overworld', mode:'STRUCTURE', bounds});
const structureOptions = () => ({showStructures:true, filtered:new Set([DUNGEON_KIND])});

test('both Smooth modes stage overworld structures and hold refinement only for the distant seed scan', async () => {
  const query = structureQuery({minX:0, minZ:0, maxX:128, maxZ:128});
  for (const generator of ['rwg2-smooth-291', 'rwg2-smooth', 'rwg-alpha']) {
    for (const dimension of ['overworld', 'twilight']) {
      for (const step of [4, 8, 32]) {
        const events = [];
        const scan = testViewportScan({
          holdRefinement() { events.push('hold'); return () => events.push('release'); },
          async request(_action, q) { events.push(q.structureGroup || 'full'); return []; },
        });
        await scan.refresh({...query, dimension}, {...structureOptions(), overworldGenerator:generator, step});
        let expected = ['full'];
        if (dimension === 'overworld' && generator !== 'rwg-alpha') {
          expected = step < 8 ? ['seed', 'full'] : ['hold', 'seed', 'release', 'full'];
        }
        assert.deepEqual(events, expected, `${generator} / ${dimension} / ${step}`);
      }
    }
  }
});

test('default zoom publishes one central RWG2 seed region before the original full scans without holding biome work',async()=>{
  const bounds = {minX:-1900,minZ:-1400,maxX:2200,maxZ:1600};
  const events = [], quickMarker = {kind:'MINESHAFT',x:8,z:8};
  let visible = [], completed;
  const scan = testViewportScan({
    onBatch:items => { visible = items; },
    onComplete:result => { completed = result.items; },
    async request(action,q,options) {
      events.push({group:q.structureGroup || 'full', bounds:q.bounds, priority:options.priority});
      if (q.structureGroup === 'seed') return [quickMarker];
      if (events.length === 2) assert.deepEqual(visible,[quickMarker]);
      return [{kind:'VILLAGE',x:q.bounds.minX+1,z:q.bounds.minZ+1}];
    },
  });
  await scan.refresh(structureQuery(bounds), {...structureOptions(), overworldGenerator:'rwg2-smooth', step:4});
  assert.deepEqual(events[0],{group:'seed',priority:0,bounds:{minX:0,minZ:0,maxX:1024,maxZ:1024}});
  assert.equal(events.filter(e=>e.group==='seed').length,1);
  const original = await collectStructureView(async(action,q)=>[{kind:'VILLAGE',x:q.bounds.minX+1,z:q.bounds.minZ+1}],{bounds},{centreFirst:true});
  assert.deepEqual(completed,original.items);
});

test('the RWG2 viewport releases the refinement hold after publishing seed markers and before scanning terrain',async()=>{
  const bounds = {minX:0,minZ:0,maxX:128,maxZ:128}, events = [];
  let held = false, visible, completed;
  const scan = testViewportScan({
    holdRefinement() { held = true; return () => { held = false; }; },
    onBatch:items => { visible = items; },
    onComplete:result => { completed = result.items; },
    async request(action,q,options) {
      events.push(q.structureGroup || 'full');
      if (q.structureGroup === 'seed') {
        assert.equal(held,true);
        assert.equal(options.priority,0);
        return [{kind:'MINESHAFT',x:1,z:1}];
      }
      assert.equal(held,false);
      assert.equal(visible[0].kind,'MINESHAFT');
      return [{kind:'MINESHAFT',x:1,z:1},{kind:'VILLAGE',x:8,z:8}];
    },
  });
  await scan.refresh(structureQuery(bounds), {...structureOptions(), overworldGenerator:'rwg2-smooth', step:32});
  assert.deepEqual(events,['seed','full']);
  assert.equal(completed.length,2);
  assert.equal(scan.loadedBounds,bounds);
});

test('hidden structures launch no automatic work and hiding aborts all active region requests',async()=>{
  const q = structureQuery({minX:0,minZ:0,maxX:2048,maxZ:1024});
  const signals = [], options = structureOptions();
  let busy;
  const scan = testViewportScan({
    onBusy:value => { busy = value; },
    request(action,region,{signal}) {
      signals.push(signal);
      return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('CANCELLED')),{once:true}));
    },
  });
  await scan.refresh(q,{...options,showStructures:false});
  assert.equal(signals.length,0);
  assert.equal(busy,false);
  const pending = scan.refresh(q,options);
  await scan.refresh(q,{...options,showStructures:false});
  await pending;
  assert.equal(signals.length,2);
  assert.ok(signals.every(signal=>signal.aborted));
  assert.equal(busy,false);
  assert.equal(scan.loadedBounds,null);
});

test('a late batch from an old world cannot publish or mark its replacement scan idle',async()=>{
  const bounds = {minX:0,minZ:0,maxX:256,maxZ:256};
  const q = structureQuery(bounds), options = structureOptions();
  const old = Promise.withResolvers(), next = Promise.withResolvers(), published = [];
  let busy;
  const scan = testViewportScan({
    onBusy:value => { busy = value; },
    request:(_,region)=>region.seed === '0' ? old.promise : next.promise,
    onBatch:items=>published.push(items[0].kind),
    onComplete:result=>published.push(result.items[0].kind),
  });
  const first = scan.refresh(q,options);
  const second = scan.refresh({...q,seed:'1'},options);
  old.resolve([{kind:'VILLAGE',x:8,z:8}]);
  await first;
  assert.deepEqual(published,[]);
  assert.equal(busy,true);
  assert.equal(scan.loadedBounds,null);
  next.resolve([{kind:'MINESHAFT',x:8,z:8}]);
  await second;
  assert.deepEqual(published,['MINESHAFT','MINESHAFT']);
  assert.equal(busy,false);
  assert.equal(scan.loadedBounds,bounds);
});

test('PNG file identity is captured before the asynchronous encoder returns',()=>{
  const f=exportFixture({bounds:{minX:0,minZ:0,maxX:512,maxZ:512}});
  let callback;
  Object.assign(f.view,{showStructures:false,isFullyLoaded:()=>true,draw(){},canvas:{toBlob:fn=>{callback=fn;}}});
  f.$('screenshot').onclick();f.world.seed='123';f.world.dimension='moon';callback('png');
  assert.equal(f.downloads[0].name,'amidst-overworld-0.png');
});

test('the structure export batches a fixed view and filter snapshot independently of panning',async()=>{
  const bounds={minX:0,minZ:0,maxX:2048,maxZ:512},requests=[];
  const f=exportFixture({bounds,request:async(action,q,options)=>{
    requests.push({q,options});
    f.view.bounds=()=>({minX:4096,minZ:0,maxX:6144,maxZ:512});f.view.filtered.add('VILLAGE');
    return [{kind:'VILLAGE',x:q.bounds.minX+8,z:8}];
  }});
  f.$('export-limit').value='2';
  await f.$('export-json').onclick();
  const exported=JSON.parse(f.downloads[0].content);
  assert.equal(requests.length,2);assert.ok(requests.every(r=>r.options.priority===2&&r.q.excludedKinds.length===0));
  assert.deepEqual(exported.bounds,bounds);assert.equal(exported.structures.length,2);assert.equal(exported.selectionOrder,'region-scan');
  assert.equal(f.$('export-json').disabled,false);
});

test('ordinary structures publish before dungeon scans and remain available after a dungeon failure',async()=>{
  const bounds = {minX:0,minZ:0,maxX:256,maxZ:256}, events = [];
  const village = {kind:'VILLAGE',x:8,z:8};
  let visible, failure, busy;
  const scan = testViewportScan({
    onBatch:items => { visible = items; },
    onBusy:value => { busy = value; },
    onComplete:assert.fail,
    onError:(error,partial)=>{ failure = error.message; visible = partial; },
    async request(action,q) {
      events.push(q);
      if (q.structureGroup === 'dungeons') {
        assert.deepEqual(visible,[village]);
        throw Error('Cave failed');
      }
      assert.ok(q.excludedKinds.includes(DUNGEON_KIND));
      return [village];
    },
  });
  await scan.refresh(structureQuery(bounds), {showStructures:true,filtered:new Set()});
  assert.equal(events.length,2);
  assert.deepEqual(visible,[village]);
  assert.equal(scan.loadedBounds,null);
  assert.equal(failure,'Cave failed');
  assert.equal(busy,false);
});

test('dungeon completion joins ordinary markers; disabling it launches only the ordinary scan',async()=>{
  const bounds = {minX:-256,minZ:-256,maxX:256,maxZ:256}, events = [];
  const options = {showStructures:true,filtered:new Set()};
  let completed;
  const scan = testViewportScan({
    onComplete:result => { completed = result.items; },
    async request(action,q) {
      events.push(q);
      return [{kind:q.structureGroup==='dungeons'?DUNGEON_KIND:'VILLAGE',x:q.bounds.minX+8,z:q.bounds.minZ+8}];
    },
  });
  await scan.refresh(structureQuery(bounds), options);
  assert.equal(completed.length,8);
  assert.equal(scan.loadedBounds,bounds);
  assert.equal(events.filter(q=>q.structureGroup==='dungeons').length,4);
  options.filtered.add(DUNGEON_KIND);
  events.length = 0;
  await scan.refresh(structureQuery(bounds), options);
  assert.equal(completed.length,4);
  assert.ok(events.every(q=>q.structureGroup!=='dungeons'));
});
