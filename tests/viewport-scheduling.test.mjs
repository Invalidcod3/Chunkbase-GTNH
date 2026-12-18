import test from 'node:test';
import {exportFixture} from './helpers/map-exports.mjs';
import assert from 'node:assert/strict';
import {collectStructureView} from '../dist/engine/structure-query.js';
import {DUNGEON_KIND} from '../dist/engine/dungeon-query.js';
import {testViewportScan} from './helpers/viewport-scan.mjs';

const structureQuery = bounds => ({seed:'0', dimension:'overworld', mode:'STRUCTURE', bounds});
const structureOptions = () => ({showStructures:true, filtered:new Set([DUNGEON_KIND])});

test('dense scans coalesce intermediate paints while small scans and both endpoints stay responsive', async () => {
  const bounds={minX:0,minZ:0,maxX:20*1024,maxZ:1024};
  for (const count of [1,16000]) {
    const frames=[];
    let time=0, result;
    const scan=testViewportScan({
      now:()=>time,
      async request(_,q) {
        time+=20;
        if(time!==20)return [];
        return Array.from({length:count},(_,i)=>({
          kind:'MINESHAFT',x:q.bounds.minX+i%128,z:q.bounds.minZ+Math.floor(i/128),
        }));
      },
      onBatch(items,p){frames.push({at:time,scanned:p.scanned,count:items.length});},
      onComplete:r=>{result=r;},
    });
    await scan.refresh(structureQuery(bounds),structureOptions());
    assert.equal(frames[0].scanned,1);
    assert.equal(frames.at(-1).scanned,20);
    assert.ok(frames.every(f=>f.count===count));
    assert.equal(result.items.length,count);
    assert.equal(result.truncated,false);
    assert.equal(frames[1].at-frames[0].at,count===1?20:200);
    if(count>1)assert.deepEqual(frames.map(f=>f.scanned),[1,11,20]);
  }
});

test('resource scans coalesce redraws without changing an already published batch',async()=>{
  const bounds={minX:-2048,minZ:-1024,maxX:3072,maxZ:1024};
  for(const mode of ['FLUID','ORES']){
    const frames=[];
    let result;
    const scan=testViewportScan({
      now:()=>0,
      async request(_action,q){
        const {minX:x,minZ:z}=q.bounds;
        const point=mode==='FLUID'
          ? {x,z,kind:'FLUID_FIELD',amounts:Array(64).fill(5)}
          : {x:x+8,z:z+8,kind:'ORE_VEIN',minY:0,maxY:80};
        return q.includeTerrainStatus ? {items:[point],terrainFallback:x<0?'ore-table':undefined} : [point];
      },
      onBatch:(items,progress)=>frames.push({items,progress}),
      onComplete:r=>{result=r;},
    });
    await scan.refresh({...structureQuery(bounds),mode},{resourceFilter:{minimum:1}});
    assert.deepEqual(frames.map(f=>f.progress.scanned),[1,10]);
    assert.deepEqual(frames.map(f=>f.items.length),[1,10]);
    assert.equal(result.items.length,10);
    assert.equal(frames[0].items[0],result.items[0]);
    assert.deepEqual(frames[1].items,result.items);
    assert.equal(frames[1].progress.terrainFallback,mode==='FLUID'?undefined:'ore-table');
  }
});

test('a distant capped scan retains the centre through preview, terrain updates and completion',async()=>{
  const bounds={minX:-30720,minZ:-17280,maxX:30720,maxZ:17280};
  const marker={kind:'STRONGHOLD',x:-8,z:-8}, phases=[];
  let result;
  const scan=testViewportScan({
    now:()=>0,holdRefinement:()=>()=>{},
    async request(_action,q){
      const b=q.bounds;
      const rows=Array.from({length:64},(_,i)=>({kind:'MINESHAFT',x:b.minX+i,z:b.minZ}));
      if(b.minX<=marker.x && marker.x<b.maxX && b.minZ<=marker.z && marker.z<b.maxZ)rows.push(marker);
      return rows;
    },
    onBatch(items,p){
      assert.equal(items.filter(m=>m===marker).length,1);
      assert.ok(items.length<=20000);
      phases.push([p.phase,p.scanned,p.truncated]);
    },
    onComplete:r=>{result=r},
  });
  await scan.refresh(structureQuery(bounds),{...structureOptions(),overworldGenerator:'rwg2-smooth-291',step:32});
  assert.deepEqual(phases,[['seed',1,false],['seed',313,true],['terrain',1,false],['terrain',313,true]]);
  assert.equal(result.items.length,20000);
  assert.equal(result.truncated,true);
  assert.ok(result.items.includes(marker));
});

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

test('a superseded ore search cannot publish counts or results over the active search',async()=>{
  const q={...structureQuery({minX:-1024,minZ:-1024,maxX:0,maxZ:0}),mode:'ORES'};
  const pending=Promise.withResolvers(),events=[];
  const rows=['Iron','Tin','Iron'].map((name,i)=>({id:'mix',kind:'ORE_VEIN',x:-8-i*48,z:-8,name,minY:i*10,maxY:i*10+10}));
  let calls=0;
  const scan=testViewportScan({
    request:()=>++calls===1?pending.promise:rows,
    onBatch:items=>events.push(['batch',items.length]),
    onComplete:r=>events.push(['complete',...r.items.map(d=>d.x)]),
  });
  const first=scan.refresh(q,{resourceFilter:{text:'Tin'}});
  await scan.refresh(q,{resourceFilter:{text:'铁',minY:20}});
  pending.resolve(rows);
  await first;
  assert.deepEqual(events,[['batch',1],['complete',-104]]);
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

test('only the current RWG2 room scan uses available look-ahead and invalidation aborts every active region',async()=>{
  const query=structureQuery({minX:-256,minZ:0,maxX:256,maxZ:256});
  for(const [overworldGenerator,capacity,expected] of [
    ['rwg2-smooth-291',2,2],['rwg2-smooth-291',1,1],['rwg2-smooth',2,1],['rwg-alpha',2,1],
  ]){
    const pending=[];
    const scan=testViewportScan({
      dungeonConcurrency:()=>capacity,
      onComplete:assert.fail,
      onBatch:(_,p)=>assert.notEqual(p.phase,'dungeons'),
      request(_,q,{signal}){
        if(q.structureGroup!=='dungeons')return [];
        pending.push(signal);
        return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('CANCELLED')),{once:true}));
      },
    });
    const done=scan.refresh(query,{showStructures:true,filtered:new Set(),overworldGenerator,step:4});
    await new Promise(setImmediate);
    assert.equal(pending.length,expected);
    scan.invalidate();
    assert.ok(pending.every(s=>s.aborted));
    await done;
    assert.equal(scan.loadedBounds,null);
  }
});
