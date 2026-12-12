import test from 'node:test';
import assert from 'node:assert/strict';
import {mapHarness} from './helpers/map-view.mjs';
import {biomeRegistry} from '../dist/engine/catalog.js';
import {usesBoundedBiomeRefinement} from '../dist/engine/overworld.js';
import {tileStorageForInstallation} from '../dist/biome-tile-store.js';

function setup(t,dimension='overworld') {
  const previous=globalThis.document,images=[],queries=[],progress=[],paints=[];
  globalThis.document={createElement:()=>{const canvas={getContext:()=>({createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(image,x,y){paints.push({image,x,y});}})};images.push(canvas);return canvas;}};
  t.after(()=>{globalThis.document=previous;});
  const {map}=mapHarness(t,{width:128,height:128,request:async(_action,q)=>{
    queries.push(q);return new Uint16Array(q.width*q.height).fill(q.step===4?1:0);
  }});
  map.restorePosition({x:256,z:256,level:0});
  map.setWorld('0',dimension);
  clearTimeout(map.viewTimer);
  map.viewportPending=false; // Begin with a settled viewport.
  map.onMapProgress=value=>progress.push(value);
  map.onError=assert.fail;
  return {map,queries,images,progress,paints};
}
const settle=async map=>{while(map.tileScheduler.pendingCount)await new Promise(setImmediate);};

test('only distant Smooth overworld tiles split exact biome samples into smaller requests', async t => {
  const {map, queries} = setup(t);
  for (const generator of ['rwg2-smooth-291', 'rwg2-smooth', 'rwg-alpha']) {
    map.refinementPolicy = (dimension, step) => usesBoundedBiomeRefinement(dimension, generator, step);
    for (const dimension of ['overworld', 'twilight']) {
      map.setWorld('0', dimension);
      clearTimeout(map.viewTimer);
      map.viewportPending = false;
      for (const step of [4, 8, 32]) {
        queries.length = 0;
        await map.loadTile({key:`${step}:0:0`, tx:0, tz:0, step}, new AbortController().signal);
        const split = dimension === 'overworld' && generator !== 'rwg-alpha' && step >= 8;
        assert.equal(queries.length, split ? 16 : 1, `${generator} / ${dimension} / ${step}`);
        assert.ok(queries.every(q => q.width === (split ? 32 : 128) && q.height === q.width && q.step === step));
      }
    }
  }
});

test('live map sampling succeeds when IndexedDB is unavailable',async t=>{
  const saved=Object.getOwnPropertyDescriptor(globalThis,'indexedDB');
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,get(){throw new Error('Storage unavailable');}});
  t.after(()=>saved ? Object.defineProperty(globalThis,'indexedDB',saved) : delete globalThis.indexedDB);
  const {map,queries}=setup(t);
  map.tileStore=tileStorageForInstallation({directory:'/map/',build:{type:'native-static'},packs:[],palette:['a:a','a:b']})('0','overworld',{});
  await map.loadTile({key:'4:0:0',tx:0,tz:0,step:4},new AbortController().signal);
  assert.equal(queries.length,1);
  assert.equal(map.tiles.get('4:0:0').data.length,128*128);
});

test('only completed biome tiles reach persistent storage and cancelled reads cannot install tiles',async t=>{
  const {map,queries}=setup(t);
  const writes=[], job={key:'4:0:0',step:4,tx:0,tz:0}, signal=new AbortController().signal;
  map.tileStore={read:async()=>null,write:(key,data)=>writes.push([key,data.length])};
  await map.loadTile({...job,preview:true},signal);
  assert.equal(writes.length,0);
  await map.loadTile(job,signal);
  assert.deepEqual(writes,[[job.key,128*128]]);
  const controller=new AbortController(), oldRead=Promise.withResolvers();
  map.tileStore.read=()=>oldRead.promise;
  const loading=map.loadTile({...job,key:'4:1:0',tx:1},controller.signal);
  controller.abort();
  oldRead.resolve(new Uint16Array(128*128));
  await loading;
  assert.equal(queries.length,2);
  assert.equal(map.tiles.has('4:1:0'),false);
});

test('disabling the disk cache during a tile read finishes the tile in memory',async t=>{
  const {map,queries}=setup(t);
  const pendingRead=Promise.withResolvers();
  const job={key:'4:0:0',step:4,tx:0,tz:0};
  map.tileStore={read:()=>pendingRead.promise,write:()=>assert.fail('Wrote to the disabled cache')};
  const loading=map.loadTile(job,new AbortController().signal);
  map.tileStore=null;
  pendingRead.resolve(new Uint16Array(128*128));
  await loading;
  assert.equal(queries.length,1);
  assert.equal(map.tiles.get(job.key).data[0],1);
});

test('bounded refinement paints completed regions while retaining preview status until the final block',async t=>{
  const {map,images}=setup(t);map.ensureTiles();await settle(map);
  map.refinementPolicy=()=>true;map.viewportPending=true;const jobs=[];
  map.request=(action,q,options)=>new Promise(resolve=>jobs.push({q,options,resolve}));
  map.ensureTiles();assert.equal(jobs.length,1);assert.equal(jobs[0].q.width,16);assert.equal(jobs[0].options.priority,2);
  jobs[0].resolve(new Uint16Array(256).fill(1));await new Promise(setImmediate);
  assert.equal(map.biomeAt(0,0),1);assert.equal(map.biomeAt(400,400),0);assert.equal(map.isFullyLoaded(),false);
  map.suspended=true;const imageCount=images.length;
  let index=1;while(map.tileScheduler.pendingCount){const job=jobs[index++];assert.ok(job);job.resolve(new Uint16Array(job.q.width*job.q.height).fill(1));await new Promise(setImmediate);}
  assert.equal(jobs.length,64);assert.equal(map.isFullyLoaded(),true);assert.equal(map.biomeAt(400,400),1);
  assert.equal(images.length,imageCount,'finishing a background batch must not recreate drawing storage');
  map.suspended=false;map.ensureTiles();assert.equal(jobs.length,64,'resume reuses completed samples');
});

test('refinement retains one canvas and paints only newly completed samples between frames',async t=>{
  const {map,paints}=setup(t);
  map.ensureTiles();await settle(map);
  map.refinementPolicy=()=>true;map.viewportPending=true;
  let job;
  const samples=[];
  map.request=(action,q)=>new Promise(resolve=>{job={q,resolve};});
  const finish=async id=>{
    samples.push({...job.q,id});
    job.resolve(new Uint16Array(job.q.width*job.q.height).fill(id));await new Promise(setImmediate);
  };
  const draw=()=>map.drawBiomes({drawImage(){}});
  map.ensureTiles();await finish(1);draw();
  const partial=map.tiles.get('4:0:0'),image=partial.image;
  paints.length=0;
  await finish(2);await finish(3);
  assert.equal(paints.length,0,'paint is deferred to the next draw');
  draw();
  assert.equal(map.tiles.get('4:0:0').image,image,'the same canvas survives every block');
  assert.equal(paints.reduce((sum,p)=>sum+p.image.width*p.image.height,0),512);
  for(const {x,y,image:patch} of paints){
    assert.ok(patch.width<128 && patch.height<128);
    for(let dy=0;dy<patch.height;dy++)for(let dx=0;dx<patch.width;dx++){
      const wx=(x+dx)*4,wz=(y+dy)*4;
      const block=samples.find(b=>wx>=b.x && wx<b.x+b.width*b.step && wz>=b.z && wz<b.z+b.height*b.step);
      assert.ok(block && block.id>=2,'patch stays inside newly refined blocks');
      const rgb=parseInt(biomeRegistry.at(block.id).color.slice(1),16),pos=4*(dy*patch.width+dx);
      assert.deepEqual([...patch.data.subarray(pos,pos+4)],[rgb>>16,(rgb>>8)&255,rgb&255,255]);
    }
  }
  map.recolorTiles();draw();
  assert.equal(paints.at(-1).image.width,128);assert.equal(paints.at(-1).image.height,128);
  map.viewportPending=false;
  while(map.tileScheduler.pendingCount)await finish(4);
  draw();assert.equal(map.tiles.get('4:0:0'),partial);assert.equal(partial.image,image);
  assert.equal(map.isFullyLoaded(),true);
});

test('settled refinement batches return to small requests when the viewport starts moving',async t=>{
  const {map}=setup(t);map.ensureTiles();await settle(map);map.refinementPolicy=()=>true;
  const widths=[],visits=new Uint8Array(128*128);let job;
  map.request=(action,q)=>new Promise(resolve=>{
    widths.push(q.width);job={q,resolve};
    for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++)visits[(q.z/q.step+y)*128+q.x/q.step+x]++;
  });
  map.ensureTiles();assert.equal(job.q.width,32);assert.equal(job.q.height,32);
  map.viewportPending=true;
  job.resolve(new Uint16Array(1024));await new Promise(setImmediate);
  assert.equal(job.q.width,16);assert.equal(job.q.height,16);
  map.viewportPending=false;
  while(map.tileScheduler.pendingCount){job.resolve(new Uint16Array(job.q.width*job.q.height));await new Promise(setImmediate);}
  assert.equal(widths.filter(w=>w===16).length,4);assert.equal(widths.filter(w=>w===32).length,15);
  assert.ok(visits.every(count=>count===1));
  assert.equal(map.isFullyLoaded(),true);
});

test('unrefined border pixels use the nearest valid preview column after clipping',async t=>{
  const {map}=setup(t);
  map.bounds=()=>({minX:-30000000,minZ:0,maxX:-29999616,maxZ:512});
  map.request=async(_action,q)=>Uint16Array.from({length:q.width*q.height},(_,i)=>1+i%q.width);
  map.ensureTiles();await settle(map);
  const coarse=[...map.tiles.values()][0].query;
  let job;map.refinementPolicy=()=>true;
  map.request=(_action,q)=>new Promise(resolve=>{job={q,resolve};});
  map.ensureTiles();const x=job.q.x;
  assert.ok(x<coarse.x);
  job.resolve(new Uint16Array(job.q.width*job.q.height).fill(7));await new Promise(setImmediate);
  assert.equal(map.biomeAt(x,384),1);
  assert.equal(map.biomeAt(x-4,384),undefined);
  map.cancelTiles();job.resolve(new Uint16Array(job.q.width*job.q.height));await new Promise(setImmediate);
  assert.equal(map.biomeAt(x,0),7);assert.equal(map.isFullyLoaded(),false);
});

test('a shared tile finishing after a pan keeps the newly visible tile canvas',async t=>{
  const {map}=setup(t), jobs=new Map();
  map.progressive=false;
  map.goto(512,256);
  map.request=(_action,q)=>new Promise(resolve=>jobs.set(q.x,()=>resolve(new Uint16Array(q.width*q.height))));
  map.ensureTiles();
  map.goto(1024,256);
  map.ensureTiles();
  jobs.get(1024)();await new Promise(setImmediate);
  const tile=map.tiles.get('4:2:0'), image=tile.image;
  assert.equal(image.width,128);
  jobs.get(512)();await new Promise(setImmediate);
  assert.equal(tile.image,image);
  assert.equal(image.width,128);
  jobs.get(0)();await settle(map);
});

test('quality allocation refines an existing preview while other tiles still need coverage',async t=>{
  const {map}=setup(t),jobs=[];map.allocation=50;map.allocationWorkers=4;map.tileConcurrency=4;
  map.bounds=()=>({minX:0,minZ:0,maxX:4096,maxZ:512});
  map.request=(action,q,options)=>new Promise(resolve=>jobs.push({q,options,resolve}));
  map.ensureTiles();assert.equal(jobs.length,4);assert.ok(jobs.every(j=>j.options.workClass==='coverage'));
  jobs[0].resolve(new Uint16Array(4096));await new Promise(setImmediate);
  map.ensureTiles();assert.equal(jobs[4].options.workClass,'refine');assert.equal(jobs[4].q.step,4);assert.equal(jobs[4].q.x,jobs[0].q.x);
  jobs[4].resolve(new Uint16Array(16384).fill(1));await new Promise(setImmediate);
  const exact=map.tiles.get(`4:${jobs[0].q.x/512}:0`);assert.equal(exact.preview,false);assert.equal(exact.data[0],1);
  map.allocation=0;map.ensureTiles();assert.equal(jobs.at(-1).options.workClass,'coverage');
  assert.ok(jobs.every(j=>!j.options.signal.aborted));
  jobs.forEach(j=>j.resolve(new Uint16Array(j.q.width*j.q.height)));await settle(map);
  assert.equal(map.tiles.get(`4:${jobs[0].q.x/512}:0`),exact);
});

test('a provider can bypass redundant preview work while preserving tiles and other dimensions',async t=>{
  const {map,queries}=setup(t,'twilight');map.previewPolicy=key=>key!=='twilight';
  map.ensureTiles();await settle(map);
  assert.equal(queries.length,1);assert.equal(queries[0].width,128);assert.equal(queries[0].step,4);assert.equal(map.isFullyLoaded(),true);
  const tile=map.tiles.get('4:0:0');map.ensureTiles();assert.equal(queries.length,1);assert.equal(map.tiles.get('4:0:0'),tile);
  map.setWorld('0','overworld');map.ensureTiles();await settle(map);
  assert.equal(queries[1].width,64);assert.equal(map.isFullyLoaded(),false);
  map.ensureTiles();await settle(map);assert.equal(map.isFullyLoaded(),true);
});

test('higher tile concurrency feeds custom worker counts and lowering it preserves running queries',async t=>{
  const {map}=setup(t),jobs=[];
  map.bounds=()=>({minX:0,minZ:0,maxX:5120,maxZ:512});map.tileConcurrency=8;
  map.request=(action,q,options)=>new Promise(resolve=>jobs.push({q,options,resolve}));
  map.ensureTiles();assert.equal(map.tileScheduler.pendingCount,8);
  map.tileConcurrency=4;map.ensureTiles();assert.equal(jobs.length,8);assert.ok(jobs.every(j=>!j.options.signal.aborted));
  jobs.forEach(j=>j.resolve(new Uint16Array(j.q.width*j.q.height)));await settle(map);
});
test('manual retry only resamples the failed tile and preserves its successful neighbour',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const {map,progress}=setup(t),calls=[];
  map.progressive=false;
  map.goto(512,256);
  let unavailable=true;
  map.onError=()=>{};
  map.request=async (_action,q)=>{
    calls.push(q.x);
    if(unavailable && q.x===512)throw Error('unavailable');
    return new Uint16Array(q.width*q.height);
  };
  for(const delay of [500,1000,0]){
    map.ensureTiles();await settle(map);t.mock.timers.tick(delay);
  }
  map.ensureTiles();
  assert.equal(progress.at(-1).failed,1);
  assert.equal(map.isFullyLoaded(),false);
  const good=map.tiles.get('4:0:0');
  unavailable=false;
  map.retryFailedTiles();map.ensureTiles();await settle(map);
  assert.equal(calls.filter(x=>x===0).length,1);
  assert.equal(calls.filter(x=>x===512).length,4);
  assert.equal(map.tiles.get('4:0:0'),good);assert.equal(map.isFullyLoaded(),true);
  map.recolorTiles();assert.equal(map.tiles.get('4:0:0'),good);
});

test('panning releases obsolete tile slots immediately and ignores even uncancellable late replies',async t=>{
  const {map}=setup(t),jobs=[];
  map.request=(action,q,options)=>new Promise(resolve=>jobs.push({q,...options,resolve}));
  map.ensureTiles();assert.equal(map.tileScheduler.pendingCount,1);
  map.bounds=()=>({minX:4096,minZ:0,maxX:4608,maxZ:512});map.ensureTiles();
  assert.equal(jobs[0].signal.aborted,true);assert.equal(jobs[1].priority,0);assert.equal(map.tileScheduler.pendingCount,1);
  jobs[0].resolve(new Uint16Array(4096));await new Promise(setImmediate);
  assert.equal(map.tiles.has('4:0:0'),false);assert.equal(map.tileScheduler.pendingCount,1);
  map.showBiomes=false;map.ensureTiles();assert.equal(jobs[1].signal.aborted,true);assert.equal(map.tileScheduler.pendingCount,0);
  jobs[1].resolve(new Uint16Array(4096));await new Promise(setImmediate);assert.equal(map.tiles.size,0);
});

test('the same viewport gets a labelled preview then exact tiles for every dimension',async t=>{
  for(const dimension of ['overworld','twilight','end','moon']) await t.test(dimension,async t=>{
    const {map,queries,images,progress}=setup(t,dimension);
    map.ensureTiles();await settle(map);
    assert.equal(queries[0].width,64);assert.equal(queries[0].step,8);assert.equal(images[0].width,64);
    assert.equal(queries[0].preview,true);
    assert.equal(map.isFullyLoaded(),false);assert.equal(map.biomeAt(300,300),0);
    map.ensureTiles();await settle(map);
    assert.ok(progress.some(p=>p.previews===1));assert.equal(queries[1].width,128);assert.equal(queries[1].step,4);
    assert.equal(queries[1].preview,undefined);
    assert.equal(map.biomeAt(300,300),1);assert.equal(map.isFullyLoaded(),true);
    map.ensureTiles();assert.equal(queries.length,2);assert.equal(progress.at(-1).remaining,0);
  });
});

test('newly visible empty tiles are scheduled before refinement of existing previews',async t=>{
  const {map,queries}=setup(t);map.ensureTiles();await settle(map);
  map.bounds=()=>({minX:0,minZ:0,maxX:1024,maxZ:512});map.ensureTiles();await settle(map);
  assert.equal(queries[1].x,512);assert.equal(queries[1].step,8);
  assert.equal(queries[2].x,0);assert.equal(queries[2].step,4);
});

test('layer-only refresh keeps completed biomes but cancels stale in-flight tiles; seed changes discard them',async t=>{
  const {map}=setup(t);map.progressive=false;map.ensureTiles();await settle(map);
  const tile=map.tiles.get('4:0:0');
  map.setWorld('0','overworld',{preserveBiomes:true});assert.equal(map.tiles.get('4:0:0'),tile);
  map.setWorld('1','overworld',{preserveBiomes:true});assert.equal(map.tiles.size,0);
});

test('missing biome implementations finish without endless refinement; coarse failures can retry exact',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const {map,queries}=setup(t);map.request=async()=>null;
  map.ensureTiles();await settle(map);map.ensureTiles();assert.equal(map.isFullyLoaded(),true);
  map.tiles.clear();map.onError=()=>{};
  map.request=async(action,q)=>{queries.push(q);if(q.step===8)throw new Error('coarse failed');return new Uint16Array(q.width*q.height);};
  map.ensureTiles();await settle(map);t.mock.timers.tick(500);
  map.ensureTiles();await settle(map);assert.equal(queries.at(-1).step,4);assert.equal(map.isFullyLoaded(),true);
});

test('preview and refinement independently crop the world edge and use their own query coordinates',async t=>{
  const {map,queries}=setup(t);
  map.bounds=()=>({minX:-30000000,minZ:0,maxX:-29999616,maxZ:512});
  map.ensureTiles();await settle(map);
  const coarse=queries[0];assert.equal(coarse.step,8);
  assert.ok(coarse.x>=-29999983);assert.equal(map.biomeAt(-30000000,0),undefined);
  assert.equal(map.biomeAt(coarse.x,0),0);assert.equal(map.isFullyLoaded(),false);
  map.ensureTiles();await settle(map);
  const fine=queries[1];assert.equal(fine.step,4);assert.ok(fine.x+2>=-29999983);
  assert.ok(fine.x<coarse.x);assert.equal(map.biomeAt(fine.x,0),1);
  assert.equal(map.biomeAt(-30000000,0),undefined);assert.equal(map.isFullyLoaded(),true);
});

test('zoom previews cannot cover sharper cached terrain; rendering and hover agree until refinement',async t=>{
  for(const oldStep of [2,8]) await t.test('retained step '+oldStep,async t=>{
    const {map}=setup(t);
    const old={step:oldStep,tx:0,tz:0,preview:false,imageVersion:map.paletteRevision,image:{name:'retained'},data:new Uint16Array(128*128).fill(2),query:{x:0,z:0,step:oldStep,width:128,height:128}};
    map.tiles.set(`${oldStep}:0:0`,old);
    const drawOrder=()=>{const drawn=[];map.drawBiomes({drawImage:(image,...position)=>drawn.push({image,position})});return drawn;};
    assert.equal(drawOrder().at(-1).image,old.image);assert.equal(map.biomeAt(100,100),2);
    assert.equal(map.isFullyLoaded(),false);
    map.ensureTiles();await settle(map);
    const preview=map.tiles.get('4:0:0');
    // A finer retained tile stays on top. Equal-resolution target previews may replace it.
    assert.equal(drawOrder().at(-1).image,oldStep<8?old.image:preview.image);
    assert.equal(map.biomeAt(100,100),oldStep<8?2:0);
    if(oldStep===2)assert.equal(map.biomeAt(300,300),0); // uncovered area still uses preview
    assert.equal(map.isFullyLoaded(),false);
    map.ensureTiles();await settle(map);
    assert.equal(drawOrder().at(-1).image,map.tiles.get('4:0:0').image);
    assert.equal(map.biomeAt(100,100),1);assert.equal(map.isFullyLoaded(),true);
    map.x+=40;
    const moved=drawOrder().find(d=>d.image===old.image);
    assert.equal(moved.position[0],-10); // world-anchored while panning
    map.setWorld('1','overworld');
    assert.equal(drawOrder().length,0);assert.equal(map.biomeAt(100,100),undefined);
  });
});
