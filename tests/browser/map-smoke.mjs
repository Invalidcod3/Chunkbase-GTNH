import {checkStartupNotices} from './startup-notices.mjs';
import {checkStartupRecovery} from './startup-recovery.mjs';
import {checkPlantCatalog,checkMineralCatalog} from './optional-catalogs.mjs';

async function checkRasterBudgets(){
  for(const auxiliary of [false,true]){
    const worker=new Worker('/raster-budget-worker.mjs'+(auxiliary?'?role=auxiliary':''),{type:'module'});
    try{
      const row=await new Promise((resolve,reject)=>{
        worker.onmessage=event=>resolve(event.data);
        worker.onerror=event=>reject(Error(event.message));
      });
      if(row.budget!==(auxiliary?1:8)*1048576 || row.compact!==1048576 || row.oldest!==(auxiliary?null:37) || row.override!==37)
        throw Error('Incorrect worker raster budget: '+JSON.stringify(row));
      if(!row.rwgHits.every(hit=>hit===(!row.compactDevice&&!auxiliary)))throw Error('Incorrect RWG worker raster eviction');
      if(row.dungeonHit!==(!row.compactDevice&&!auxiliary) || row.compactDungeonHit || !row.overrideDungeonHit)
        throw Error('Incorrect worker dungeon mask eviction');
    }finally{worker.terminate();}
  }
}

async function checkWebGpuMineshafts(){
  const {GpuCompute}=await import('/engine/gpu-compute.js');
  const {mineshaftPlan}=await import('/engine/gpu-compute-plans.js');
  const samples=await (await fetch('/mineshaft-starts-291.json')).json();
  const gpu=new GpuCompute();
  gpu.setLevel(4);
  try {
    if(!await gpu.ready())throw Error('WebGPU unavailable or self-test failed: '+gpu.state);
    let chunks=0,hits=0;
    for(const {seed,bounds,starts} of samples){
      const expected=new Set(starts.map(point=>point.join(':')));
      for(const [x,z,right,end] of bounds){
        const plan=mineshaftPlan({seed,dimension:'overworld',config:{overworldGenerator:'rwg2-smooth-291'},
          bounds:{minX:x*16,minZ:z*16,maxX:right*16,maxZ:end*16}});
        // Dispatch directly so small ranges cannot silently take the CPU path.
        const actual=await gpu.dispatch(plan),reference=plan.reference();
        if(actual.some((flag,i)=>flag!==reference[i]))throw Error('GPU mine flags differ for '+seed);
        for(const point of plan.markers(actual)){
          const key=(point.x-8)/16+':'+(point.z-8)/16;
          if(!expected.delete(key))throw Error('Unexpected mine '+seed+' '+key);
          hits++;
        }
        chunks+=plan.count;
      }
      if(expected.size)throw Error('Missing mine starts for '+seed);
    }
    if(chunks!==89517 || hits!==214)throw Error('Incomplete GPU mine fixture');
  } finally {gpu.setLevel(0);}
}

async function checkResourceTerrainRelease(){
  const worker=new Worker('/engine/worker.js',{type:'module'});
  let releases=0;
  function waitFor(matches){
    return new Promise((resolve,reject)=>{
      worker.onerror=e=>reject(Error(e.message));
      worker.onmessage=({data})=>{
        if(data.type==='resourceTerrainReleased')releases++;
        if(matches(data)){
          if(data.error)reject(Error(data.error));else resolve();
        }
      };
    });
  }
  try{
    await waitFor(data=>data.type==='ready');
    const resource=waitFor(data=>data.id===1);
    worker.postMessage({action:'predictResources',id:1,epoch:0,query:{seed:'620319',dimension:'overworld',mode:'ORES',
      bounds:{minX:0,minZ:0,maxX:1,maxZ:1},config:{overworldGenerator:'rwg2-smooth-291'}}});
    await resource;
    const barrier=waitFor(data=>data.id===2);
    worker.postMessage({action:'reset',epoch:1,releaseTerrain:true});
    worker.postMessage({action:'sampleBiomes',id:2,epoch:1,query:{seed:'5',dimension:'moon',x:0,z:0,width:1,height:1,step:1}});
    await barrier;
    if(releases!==1)throw Error('Resource-only terrain was not released on leaving the world');
  }finally{worker.terminate();}
}

async function checkDungeonContextMenu(){
  const {createMapContextMenu}=await import('/map-context-menu.js');
  const menu=byId('map-context-menu').cloneNode(true);
  document.body.append(menu);
  const copied=[],verified=[];
  try {
    const actions=createMapContextMenu(menu,{canvas:menu},{getLanguage:()=>'zh',copy:s=>copied.push(s),verify:m=>verified.push(m)});
    const marker={kind:'VANILLA_SPAWNER_DUNGEON',x:252,y:18,z:-56};
    const open=marker=>actions.open({clientX:8,clientY:8,point:marker,marker,name:marker.kind});
    for(const action of ['verify','copy','tp']){
      open(marker);
      if(!menu.querySelector('[data-verification]').hidden)throw Error('Dungeon verification exposed');
      menu.querySelector('[data-action="'+action+'"]').click();
    }
    if(verified.length || copied.join('|')!=='252, 18, -56|/tp 252 18 -56')throw Error('Wrong dungeon menu actions');
    open({...marker,kind:'VILLAGE'});
    if(menu.querySelector('[data-verification]').hidden)throw Error('Village verification hidden');
    menu.querySelector('[data-action="verify"]').click();
    if(verified[0]?.kind!=='VILLAGE')throw Error('Village verification unavailable');
  } finally { menu.remove(); }
}
const frame = document.querySelector('iframe');
const app = frame.contentWindow;
const byId = id => frame.contentDocument.getElementById(id);
const errors = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(label, predicate) {
  const deadline = performance.now() + 30_000;
  do {
    if (predicate()) return;
    await sleep(40);
  } while (performance.now() < deadline);
  throw new Error(label + ' timed out. '+JSON.stringify({
    progress:byId('progress')?.textContent, idle:byId('progress')?.hidden, count:byId('count')?.textContent,
    scale:byId('scale')?.style.width, markerError:byId('marker-error')?.textContent, errors,
  }));
}
function change(id, value) {
  byId(id).value = value;
  byId(id).dispatchEvent(new app.Event('change', {bubbles:true}));
}
// A cached scan can start and finish between animation frames. Observe writes
// to its progress text to distinguish completion from the previous idle state.
async function rescan(label, action) {
  const progress = byId('progress');
  let updated = false;
  const observer = new MutationObserver(() => { updated = true; });
  observer.observe(progress, {childList:true});
  try {
    action();
    await until(label, () => updated && progress.hidden);
    if (!byId('marker-error').hidden) throw new Error(byId('marker-error').textContent);
  } finally { observer.disconnect(); }
}
async function checkTileRetries() {
  const originalSeed = byId('seed').value, seed = '61804';
  const send = app.Worker.prototype.postMessage, attempts = new Map();
  let manual, transient, recovering = false;
  const load = value => {
    byId('seed').value = value;
    byId('seed-form').requestSubmit();
  };
  // Fail two exact tile requests at the worker boundary. Successful replies
  // still come from the worker, including the final attempt after the button click.
  app.Worker.prototype.postMessage = function(message,...args) {
    if (message.action === 'sampleBiomes' && String(message.query.seed) === seed) {
      const {step,x,z} = message.query, key = [step,x,z].join('/');
      const count = (attempts.get(key) || 0) + 1;
      attempts.set(key,count);
      manual ??= key;
      if (key !== manual) transient ??= key;
      if ((!recovering && key === manual) || (key === transient && count === 1))
        throw Error('Tile fixture unavailable');
    }
    return send.call(this,message,...args);
  };
  try {
    await rescan('world with unavailable tiles', () => load(seed));
    await until('tile failure and retry button', () => !byId('retry-map').hidden
      && byId('map-quality').textContent === '1 块底图加载失败');
    if (attempts.get(manual) !== 3 || attempts.get(transient) !== 2)
      throw Error('Unexpected automatic tile retry counts');
    recovering = true;
    byId('retry-map').click();
    await until('manual tile recovery', () => byId('retry-map').hidden && byId('map-quality').hidden);
    if (attempts.get(manual) !== 4 || attempts.get(transient) !== 2)
      throw Error('Manual retry discarded a recovered tile or missed the failed one');
  } finally {
    app.Worker.prototype.postMessage = send;
  }
  await rescan('restore world after tile recovery', () => load(originalSeed));
}

async function checkWorldExports() {
  const downloads = [];
  const link = app.HTMLAnchorElement.prototype;
  const click = link.click;
  link.click = function() {
    if (!this.download) return click.call(this);
    downloads.push({name:this.download, body:app.fetch(this.href).then(response => response.json())});
  };
  try {
    const originalSeed = byId('seed').value;
    byId('export-json').click();
    if (!byId('export-csv').disabled) throw new Error('A second export was allowed while the first was running');
    byId('seed').value = 'invalid';
    change('dimension','twilight');
    if (byId('dimension').value !== 'overworld' || byId('seed').value !== 'invalid') throw new Error('Rejected world edit changed the active controls');
    await until('export from the original world', () => downloads.length && !byId('export-json').disabled);
    const exported = await downloads[0].body;
    if (exported.seed !== originalSeed || exported.dimension !== 'overworld' || !exported.structures.some(m => m.kind === 'ROGUELIKE_DUNGEON'))
      throw new Error('Rejected world edit interrupted or changed the structure export');

    const nextSeed = '-9223372036854775808';
    await rescan('world change during biome export', () => {
      byId('export-biomes').click();
      if (!byId('export-json').disabled) throw new Error('Biome export did not start');
      byId('seed').value = nextSeed;
      byId('seed-form').requestSubmit();
    });
    await until('cancelled export controls', () => !byId('export-biomes').disabled);
    if (downloads.length !== 1) throw new Error('The previous world produced a late download');
    byId('export-biomes').click();
    await until('biome export from the new world', () => downloads.length === 2);
    const raster = await downloads[1].body;
    if (raster.seed !== nextSeed || downloads[1].name !== 'amidst-overworld-'+nextSeed+'-biomes.json'
        || !raster.width || raster.indices.length !== raster.width*raster.height) throw new Error('New world exported the wrong biome raster');
  } finally {
    link.click = click;
  }
}

async function checkComputePreferences() {
  const storage = app.localStorage;
  const workers = byId('compute-parallelism');
  const target = () => byId('parallelism-status').textContent.match(/^(?:Requested|目标) (\d+)/)?.[1];
  const originalTarget = target();
  const preview = (id,value) => {
    byId(id).value = value;
    byId(id).dispatchEvent(new app.Event('input',{bubbles:true}));
  };
  preview('compute-parallelism','5');
  if (byId('custom-threads-row').hidden || target() !== originalTarget)
    throw Error('Previewing custom parallelism changed the worker target');
  change('compute-parallelism','5');
  change('custom-threads','3');
  change('custom-threads','65');
  if (byId('custom-threads').validity.valid || target() !== '3') throw Error('Invalid custom thread count was applied');
  change('compute-parallelism','2');
  if (target() !== '2' || storage.getItem('amidst-compute-custom-v1') !== '3')
    throw Error('Switching to a preset lost the last valid custom thread count');
  change('compute-parallelism','5');
  if (target() !== '3') throw Error('Returning to custom did not restore three workers');
  preview('gpu-rendering','1');
  change('gpu-rendering','1');
  preview('compute-allocation','37');
  change('compute-allocation','37');

  app.location.reload();
  await until('reloaded compute settings', () => byId('compute-parallelism') !== workers && byId('map-loading')?.hidden);
  if (byId('compute-parallelism').value !== '5' || byId('custom-threads').value !== '3' || target() !== '3'
      || byId('gpu-rendering').value !== '1' || byId('compute-allocation').value !== '37')
    throw Error('Reload did not restore the applied worker, GPU and allocation settings');
  byId('language').click();
  if (byId('parallelism-label').textContent !== '自定义：3 个线程' || byId('gpu-rendering').getAttribute('aria-valuetext') !== '轻量绘图'
      || byId('allocation-label').textContent !== '观感倾向 37%') throw Error('Switching languages lost the restored settings labels');
}

async function checkGeneratorRoundTrip() {
  for (const id of ['overworld-generator','notice-overworld-generator','update-overworld-generator']) {
    if (byId(id).labels[0].querySelector('span').textContent!=='World generation mode')
      throw Error('Outdated generator label on '+id);
  }
  for (const generator of ['rwg-alpha','rwg2-smooth-291','rwg-alpha','rwg2-smooth']) {
    await rescan('Overworld capabilities for '+generator, () => change('overworld-generator',generator));
    if (byId('ore-generator').value!=='gt-2.9') throw Error('Terrain selection changed the ore version');
    const row = Array.from(byId('capability-table').querySelectorAll('tr')).find(tr=>tr.cells[0].textContent==='Overworld');
    const capabilities = Array.from(row.cells,cell=>cell.textContent).join('|');
    const smooth = generator !== 'rwg-alpha';
    if (byId('ore-terrain-setting').hidden !== (generator!=='rwg2-smooth-291')
        || byId('notice-overworld-generator').value!==generator || byId('update-overworld-generator').value!==generator)
      throw Error('Stale ore terrain control or generator selection for '+generator);
    const spawners = byId('kind-filters').querySelector('[data-kind="VANILLA_SPAWNER_DUNGEON"]');
    if (capabilities !== ['Overworld',smooth?'Available':'—','Partial','Pack installed'].join('|')
        || Boolean(spawners) !== smooth || byId('spawn').disabled !== (generator!=='rwg2-smooth-291'))
      throw Error('Incorrect map, structures, resources or spawn for '+generator+': '+capabilities);
  }
  await rescan('legacy ores',()=>change('ore-generator','gt-2.8.4'));
  await rescan('Alpha terrain with legacy ores',()=>change('overworld-generator','rwg-alpha'));
  if (byId('ore-terrain-setting').hidden) throw Error('Missing Alpha terrain estimate for 2.8.4');
  await rescan('smooth terrain with legacy ores',()=>change('overworld-generator','rwg2-smooth-291'));
  if (byId('ore-generator').value!=='gt-2.8.4' || !byId('ore-terrain-setting').hidden)
    throw Error('Legacy ores exposed 2.9 terrain retries');
  await rescan('modern ores',()=>change('ore-generator','gt-2.9'));
  if (byId('overworld-generator').value!=='rwg2-smooth-291' || byId('ore-terrain-setting').hidden)
    throw Error('Ore selection changed terrain or failed to restore its setting');
  await rescan('restore terrain',()=>change('overworld-generator','rwg2-smooth'));
}

async function checkRegistryRecovery() {
  await fetch('/fail-next-registry',{method:'POST'});
  const previous = frame.contentDocument;
  app.location.reload();
  await until('failed registry on startup', () => frame.contentDocument !== previous && byId('map-loading')?.hasAttribute('data-failed'));
  if (byId('show-structures').checked) byId('show-structures').click();
  change('dimension','moon');
  const canvas = byId('map-canvas');
  const pixel = () => Array.from(canvas.getContext('2d').getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data).join(',');
  await until('native Moon tiles during registry outage', () => pixel() === '140,140,132,255' && byId('marker-error').hidden);
  const retry = byId('retry-map');
  if (retry.hidden) throw Error('Registry retry disappeared after the native Moon tiles loaded');
  const post = app.Worker.prototype.postMessage;
  try {
    app.Worker.prototype.postMessage = function(message,...args) {
      if (message.action === 'retryPacks') throw Error('Worker retry interrupted');
      return post.call(this,message,...args);
    };
    retry.click();
    await until('interrupted registry retry', () => !retry.disabled && byId('toast').textContent === 'Worker retry interrupted');
    if (retry.hidden || !byId('map-loading').hasAttribute('data-failed'))
      throw Error('Registry recovery became unavailable after an interrupted worker retry');
  } finally { app.Worker.prototype.postMessage = post; }
  retry.click();
  await until('registered Moon tiles after retry', () => pixel() === '69,174,130,255' && byId('map-loading').hidden && retry.hidden);
  if (canvas !== byId('map-canvas') || byId('dimension').value !== 'moon' || byId('show-structures').checked)
    throw Error('Registry recovery lost changes made during the outage');
}

async function checkPackDimensionConfig() {
  async function downloadConfig() {
    const link = app.HTMLAnchorElement.prototype, click = link.click;
    let body;
    try {
      link.click = function() {
        if (this.download !== 'gtnh-environment.json') return click.call(this);
        body = app.fetch(this.href).then(response=>response.json());
      };
      byId('config-download').click();
      if (!body) throw Error('Missing environment export');
      return await body;
    } finally { link.click = click; }
  }
  const config = await downloadConfig();
  if (config.dimensionIds.fixture_planet !== 92) throw Error('Registry recovery missed the pack dimension ID');
  config.dimensionIds.fixture_planet = 123;
  config.biomeColors = {...config.biomeColors,'fixture:moon':'#123456'};
  const transfer = new app.DataTransfer();
  transfer.items.add(new app.File([JSON.stringify(config)],'environment.json',{type:'application/json'}));
  const input = byId('config-file');
  input.files = transfer.files;
  input.dispatchEvent(new app.Event('change',{bubbles:true}));
  await until('pack dimension configuration import', () => byId('toast').textContent === '已导入环境配置');
  if ((await downloadConfig()).dimensionIds.fixture_planet !== 123) throw Error('Import lost the pack dimension ID');
  change('dimension','fixture_planet');
  async function checkDisplayColor() {
    const canvas = byId('map-canvas');
    await until('configured biome pixel', () => {
      const rgba = canvas.getContext('2d').getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data;
      return rgba.join(',') === '18,52,86,255';
    });
    const expected = 'rgb(18, 52, 86)';
    const swatch = byId('biome-filters').querySelector('[data-key="fixture:moon"] .biome-swatch');
    if (swatch?.style.backgroundColor !== expected || byId('mode-note').style.getPropertyValue('--biome-color') !== '#123456')
      throw Error('Sidebar or fixed-biome summary lost the configured map color');
    const bounds = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new app.MouseEvent('contextmenu',{clientX:bounds.left+31,clientY:bounds.top+45,bubbles:true}));
    const menu = byId('map-context-menu');
    if (menu.hidden || menu.querySelector('.map-menu-heading .ui-icon').style.color !== expected)
      throw Error('Map context menu lost the configured biome color');
    menu.dispatchEvent(new app.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  }
  await checkDisplayColor();
  const previous = frame.contentDocument;
  app.location.reload();
  await until('saved pack dimension after reload', () => frame.contentDocument !== previous
    && byId('dimension')?.value === 'fixture_planet' && byId('map-loading').hidden);
  if ((await downloadConfig()).dimensionIds.fixture_planet !== 123) throw Error('Saved view lost the imported pack dimension ID');
  await checkDisplayColor();
  byId('settings-open').click();
  const editor = byId('color-biome');
  editor.focus();
  if (!byId('settings-dialog').open || !editor.closest('[hidden][inert]') || editor.getClientRects().length
      || frame.contentDocument.activeElement === editor || editor.options.length)
    throw Error('The inactive biome color editor became visible, focusable or populated');
  byId('settings-dialog').close();
}

async function checkHistoryAndDiskTiles() {
  const seed = '9223372036854775101';
  const sampleCount = async () => Number(await (await fetch('/history-samples',{cache:'no-store'})).text());
  const submit = value => {byId('seed').value=value;byId('seed-form').requestSubmit();};
  const finished = () => byId('map-loading')?.hidden && byId('map-quality')?.hidden;
  submit(seed);
  await until('uncached history world',()=>finished() && byId('seed').value===seed);
  await until('first history tile draw',()=>byId('map-canvas').getContext('2d').getImageData(30,30,1,1).data[0]===18);
  change('ore-generator','gt-2.8.4');
  await sleep(400);
  const before = await sampleCount();
  if (!before) throw Error('Cold world did not sample its tiles');
  const x = byId('goto-x').value, z = byId('goto-z').value, scale = byId('scale').style.width;
  const previous = frame.contentDocument;
  app.location.reload();
  await until('exact tiles on refresh',()=>frame.contentDocument!==previous && byId('seed')?.value===seed && finished());
  if (byId('ore-generator').value!=='gt-2.8.4') throw Error('Reload lost the independent ore algorithm');
  if (await sampleCount()!==before) throw Error('Warm refresh recomputed completed tiles');
  const pixel = byId('map-canvas').getContext('2d').getImageData(30,30,1,1).data;
  if (pixel.join(',')!=='18,52,86,255') throw Error('Restored tile lost palette identity');
  submit('-17');
  change('dimension','moon');
  change('ore-generator','gt-2.9');
  byId('zoom-in').click();
  byId('map-canvas').dispatchEvent(new app.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
  byId('settings-open').click();
  const select = byId('seed-history');
  const option = [...select.options].find(o=>o.text.startsWith(seed+' ·'));
  if (!option) throw Error('Previous world missing from history');
  byId('settings-dialog').close();
  const storage = app.Storage.prototype, setItem = storage.setItem;
  let blocked = false;
  try {
    storage.setItem = function(key,value) {
      if (key.startsWith('amidst-history-v1:')) {
        blocked = true;
        throw new app.DOMException('Storage full','QuotaExceededError');
      }
      return setItem.call(this,key,value);
    };
    // A clean settings open is read-only. Exercise a genuine edit under quota.
    byId('show-grid').click();
    byId('settings-open').click();
    if (!blocked || select.disabled || ![...select.options].some(o=>o.text===option.text))
      throw Error('A failed history write hid previously saved views');
  } finally { storage.setItem = setItem; }
  change('seed-history',option.value);
  await until('restored historic world',()=>byId('seed').value===seed && byId('dimension').value==='fixture_planet'
    && byId('goto-x').value===x && byId('goto-z').value===z && byId('scale').style.width===scale && finished());
  if (await sampleCount()!==before) throw Error('History selection lost cached world tiles');
  if (byId('ore-generator').value!=='gt-2.8.4') throw Error('History lost the previous ore version');

  const toggleCacheInUpdate = () => {
    byId('about-open').click();
    byId('update-open').click();
    byId('update-map-disk-cache').click();
    byId('update-dialog').close();
  };
  if (!byId('map-disk-cache').checked) throw Error('Map disk cache should default to on');
  toggleCacheInUpdate();
  const oldPage = frame.contentDocument;
  app.location.reload();
  await until('refresh with disk cache off', () => frame.contentDocument!==oldPage && byId('seed')?.value===seed && finished());
  const afterDisabledRefresh = await sampleCount();
  if (byId('map-disk-cache').checked || afterDisabledRefresh===before)
    throw Error('Refreshing with disk cache off should sample the saved view again');

  const prototype = app.IDBDatabase.prototype, transaction = prototype.transaction;
  const modes = [];
  prototype.transaction = function(stores,mode,...rest) {
    if (this.name==='chunkbasenh-biome-tiles-v1') modes.push(mode ?? 'readonly');
    return transaction.call(this,stores,mode,...rest);
  };
  async function loadSeed(value) {
    submit(value);
    await new Promise(resolve=>app.requestAnimationFrame(()=>app.requestAnimationFrame(resolve)));
    await until('map tiles for '+value,finished);
  }
  try {
    await loadSeed('811299');
    if (modes.length) throw Error('Changing seeds with disk cache off accessed tile storage');
    toggleCacheInUpdate();
    await loadSeed(seed);
    if (!modes.includes('readonly') || await sampleCount()!==afterDisabledRefresh)
      throw Error('Re-enabling disk cache should reuse the originally saved tiles');
    await loadSeed('811299');
    await until('new tile writes after enabling disk cache',()=>modes.includes('readwrite'));
  } finally { prototype.transaction = transaction; }
  // The fixture and map iframe are separate same-origin windows.
  localStorage.setItem('amidst-map-disk-cache-v1','off');
  await until('disk cache disabled in another window',()=>!byId('map-disk-cache').checked && !byId('update-map-disk-cache').checked);
  localStorage.setItem('amidst-map-disk-cache-v1','on');
  await until('disk cache enabled in another window',()=>byId('map-disk-cache').checked && byId('update-map-disk-cache').checked);
}

// A second same-origin window can hold a write lock even when open() succeeded.
async function checkBlockedTiles(db,world) {
  const tx=db.transaction('tiles','readwrite'), store=tx.objectStore('tiles');
  let held=true;
  const done=new Promise((resolve,reject)=>{
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
    function keepAlive() { if(held)store.get('hold').onsuccess=keepAlive; }
    keepAlive();
  });
  const prototype=app.IDBDatabase.prototype, transaction=prototype.transaction;
  let reads=0;
  prototype.transaction=function(...args) {
    if(this.name===db.name && (!args[1]||args[1]==='readonly'))reads++;
    return transaction.apply(this,args);
  };
  const samples=async()=>Number(await (await fetch('/history-samples',{cache:'no-store'})).text());
  const submit=seed=>{byId('seed').value=seed;byId('seed-form').requestSubmit();};
  try {
    const initial=await samples();
    submit('9223372036854775101');
    await until('first map read behind the write lock',()=>reads>0);
    // Changing the cache preference must wake the current tile jobs before the deadline.
    byId('map-disk-cache').click();
    await sleep(350);
    if (await samples()===initial) throw Error('Disabling the blocked disk cache stalled live sampling');
    await until('live map with disk cache disabled',()=>byId('map-quality').hidden);
    const next=await samples();
    submit('11112222');
    byId('map-disk-cache').click();
    const previous=reads;
    const start=performance.now();
    submit('9223372036854775101');
    await until('new reads after re-enabling the cache',()=>reads>previous);
    const controller=new AbortController();
    const cancelled=world.read('new',2,controller.signal);
    await sleep(50);
    controller.abort();
    if (await Promise.race([cancelled,sleep(300)])!==null) throw Error('A cancelled tile still waited for IndexedDB');
    world.clear();
    const miss=world.read('new',2);
    await until('fallback after the read transaction deadline',()=>byId('map-quality').hidden);
    if (await miss || await samples()===next || performance.now()-start>3000)
      throw Error('A blocked tile store prevented live sampling or repeated the wait for each batch');
    if (await Promise.race([world.read('later',2),sleep(300)])!==null)
      throw Error('A new read waited for a second deadline while the store was still blocked');
  } finally {
    prototype.transaction=transaction;
    held=false;
    await done;
  }
  await world.write('resumed',new Uint16Array([1,0]));
  if ((await world.read('resumed',2))?.join()!=='1,0') throw Error('The cache did not recover after a late transaction');
}

async function checkTileStorageBoundaries() {
  const {tileStorageForInstallation} = await import('./biome-tile-store.js');
  const install = {directory:'/test/',build:{type:'test'},packs:[{id:'test',environmentId:'a'}],palette:['a:a','a:b']};
  const config = {overworldGenerator:'rwg-alpha',dimensionIds:{end:1,overworld:0}};
  const tiles = tileStorageForInstallation(install);
  const world = tiles('1','end',config), other = tiles('2','end',config);
  const key = '4:0:0', sample = new Uint16Array([1,0]);
  await world.write(key,sample);
  const recolored = tiles('1','end',{...config,biomeColors:{'a:a':'#123456'}});
  if ((await recolored.read(key,2))?.join()!=='1,0') throw Error('Display colors invalidated raw samples');
  const overworld = tiles('1','overworld',config);
  await overworld.write(key,sample);
  const overlayChanges = {...config,oreTerrainCheck:false,villagesEnabled:false,modStructures:{lootGamesEnabled:false}};
  for (const same of [tiles('1','overworld',overlayChanges),
    tiles('1','overworld',{...config,dimensionIds:{...config.dimensionIds,end:99}}),
    tiles('1','end',{...config,overworldGenerator:'rwg2-smooth'})]) {
    if ((await same.read(key,2))?.join()!=='1,0') throw Error('Unrelated settings invalidated a stored biome tile');
  }
  for (const different of [other,tiles('1','moon',config),tiles('1','overworld',{...config,overworldGenerator:'rwg2-smooth'}),
    tiles('1','end',{...config,dimensionIds:{end:99}}),
    ...[{directory:'/other/'},{build:{type:'rebuild'}},{packs:[{id:'test',environmentId:'b'}]},
      {palette:['a:b','a:a']}].map(changes=>tileStorageForInstallation({...install,...changes})('1','end',config))]) {
    if (await different.read(key,2)) throw Error('Reused a tile from a different sampling environment');
  }
  if (tileStorageForInstallation({...install,packs:[{id:'missing-identity'}]}) || await world.read(key,3))
    throw Error('Tile cache accepted an unversioned pack or unmatched size');
  await world.write('invalid',new Uint16Array([2,0]));
  if (await world.read('invalid',2)) throw Error('Out-of-palette tile was accepted');
  await other.write(key,sample);
  world.clear();
  if (await world.read(key,2) || !(await other.read(key,2))) throw Error('Map reload cleared the wrong world');

  // Fill the real database in one transaction, with older entries than any real tile.
  const db = await new Promise((resolve,reject)=>{
    const req=indexedDB.open('chunkbasenh-biome-tiles-v1');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try {
    await checkBlockedTiles(db,other);
    await other.write('corrupt-me',sample);
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('tiles','readwrite'), cursor=tx.objectStore('tiles').openCursor();
      cursor.onsuccess=()=>{
        const row=cursor.result;
        if (!row) return;
        if (row.key[1]==='corrupt-me') {
          const record=row.value;
          record.data[0]=0; // Both indices are valid but the contents have changed.
          row.update(record);
        } else row.continue();
      };
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
    });
    if (await other.read('corrupt-me',2)) throw Error('Tile with a mismatched checksum was accepted');
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('tiles','readwrite'), store=tx.objectStore('tiles'), count=store.count();
      count.onsuccess=()=>{
        for(let i=0;i<1024-count.result;i++) store.put({written:i,data:sample},['capacity',String(i)]);
      };
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
    });
    await other.write('new',sample);
    const store=db.transaction('tiles').objectStore('tiles'), size=store.count(), oldest=store.get(['capacity','0']);
    await new Promise((resolve,reject)=>{
      store.transaction.oncomplete=resolve;
      store.transaction.onabort=()=>reject(store.transaction.error);
    });
    if (size.result!==1024 || oldest.result || !(await other.read('new',2))) throw Error('Tile cache exceeded its disk budget or discarded the new tile');
    await checkDelayedTileOpen(db,other);
  } finally { db.close(); }
}

async function checkDelayedTileOpen(blocker,world) {
  // Queue the app's next open behind an upgrade. Aborting it preserves the existing tiles.
  const upgrade = indexedDB.open(blocker.name,blocker.version+1);
  upgrade.onupgradeneeded = () => upgrade.transaction.abort();
  await new Promise((resolve,reject)=>{
    upgrade.onblocked = resolve;
    upgrade.onerror = () => reject(upgrade.error);
  });
  let released = false;
  const release = new Promise(resolve=>setTimeout(()=>{
    blocker.close();
    released = true;
    resolve();
  },2000));
  world.clear();
  const misses = await Promise.all([world.read('first',2),world.read('second',2)]);
  if (released || misses.some(tile=>tile!==null)) throw Error('Tile reads waited for the blocked database');
  if (await world.read('third',2) || released) throw Error('A later tile waited for a second timeout');

  await release;
  // This probe succeeds after the application's queued open.
  await new Promise((resolve,reject)=>{
    const probe = indexedDB.open(blocker.name,1);
    probe.onsuccess = () => { probe.result.close(); resolve(); };
    probe.onerror = () => reject(probe.error);
  });
  await world.write('recovered',new Uint16Array([1,0]));
  if ((await world.read('recovered',2))?.join()!=='1,0') throw Error('Late tile database connection never recovered');
  if (await world.read('new',2)) throw Error('Clear requested during a slow open left an old tile behind');
}

async function run() {
  await checkStartupNotices(frame, until);
  await checkRasterBudgets();
  await checkDungeonContextMenu();
  const rows = () => Array.from(frame.contentDocument.querySelectorAll('[data-kind^="ROGUELIKE_DUNGEON_"]'));
  const count = row => Number(row.querySelector('.filter-count').textContent.replaceAll(',', ''));
  await until('first structure scan', () => byId('map-loading')?.hidden && byId('progress').hidden && rows().some(row => count(row)>0));
  for (const dialog of frame.contentDocument.querySelectorAll('dialog[open]')) dialog.close();
  app.addEventListener('error', event => errors.push(event.message));
  app.addEventListener('unhandledrejection', event => errors.push(String(event.reason)));
  await checkPlantCatalog(app,byId,until);
  const row = rows().find(row => count(row)>0);
  const expected = count(row), kind = row.dataset.kind;
  const currentRow = () => rows().find(r => r.dataset.kind === kind);
  row.querySelector('input').click();
  await rescan('load a world with the entrance hidden', () => {
    byId('seed').value='5';
    byId('seed-form').requestSubmit();
  });
  if (count(currentRow()) !== 0) throw new Error('Hidden Roguelike entrance is still counted');
  await rescan('restore Roguelike entrance', () => currentRow().querySelector('input').click());
  if (count(currentRow()) !== expected) throw new Error('Roguelike entrance was not restored');
  await checkTileRetries();
  await checkWorldExports();
  const calls = [];
  const send = app.Worker.prototype.postMessage;
  app.Worker.prototype.postMessage = function(message, ...args) {
    if (message.action === 'predictStructures' || message.action === 'sampleBiomes') calls.push(message.action);
    return send.call(this, message, ...args);
  };
  const size = () => byId('scale').style.width;
  await until('original map tiles', () => byId('map-quality').hidden);
  if (!byId('scale-label').textContent.endsWith('格')) throw new Error('Missing Chinese scale unit');
  const original = size();
  await rescan('zoom in', () => byId('zoom-in').click());
  if (size() === original) throw new Error('Zoom did not change the scale');
  await until('zoomed map tiles', () => byId('map-quality').hidden);
  calls.length = 0;
  await rescan('restore zoom', () => byId('zoom-out').click());
  await until('restored map tiles', () => byId('map-quality').hidden);
  if (size() !== original || calls.includes('sampleBiomes')) throw new Error('Zoom round trip lost the original scale or tiles');

  const total = byId('count').textContent;
  const terrainReleases=async()=>Number(await (await fetch('/terrain-releases',{cache:'no-store'})).text());
  const beforeLayers=await terrainReleases();
  await rescan('ore layer', () => change('marker-mode','ORES'));
  await checkMineralCatalog(byId,until);
  if (!byId('resource-status').textContent.includes('主世界地形包')) throw new Error('Missing Overworld ore terrain notice');
  byId('language').click();
  if (!byId('resource-status').textContent.includes('Overworld terrain heights')) throw new Error('Missing English Overworld ore terrain notice');
  byId('language').click();
  calls.length = 0;
  await rescan('structure layer', () => change('marker-mode','STRUCTURE'));
  if (byId('count').textContent !== total || calls.includes('predictStructures')) throw new Error('Structure round trip lost markers or cached results');
  if (await terrainReleases()!==beforeLayers) throw Error('Switching layers released terrain in the current world');

  if (byId('thaumcraft-ore-warning')?.hidden !== false) throw new Error('Custom profile silently skipped Thaumcraft structures');
  byId('language').click();
  if (!byId('thaumcraft-ore-warning').textContent.includes('aura node')) throw new Error('Missing English Thaumcraft notice');
  await until('English scale unit', () => byId('scale-label').textContent.endsWith('blocks'));
  await checkGeneratorRoundTrip();
  if (await terrainReleases()<=beforeLayers) throw Error('Leaving the generator did not release its terrain');
  await checkResourceTerrainRelease();
  if (!byId('thaumcraft-ore-warning').hidden) throw new Error('Warning carried into a stock profile');

  const beforeFreeze = byId('count').textContent, frozenScale = size();
  byId('freeze-render').click();
  calls.length = 0;
  byId('zoom-in').click();
  await until('frozen zoom', () => size() !== frozenScale);
  byId('zoom-out').click();
  await until('frozen zoom restored', () => size() === frozenScale);
  if (byId('count').textContent !== beforeFreeze || calls.length) throw new Error('Frozen viewport changed markers or requested new data');
  await rescan('resume viewport scans', () => byId('freeze-render').click());

  const centreX = () => Number(byId('goto-x').value);
  const arrow = key => byId('map-canvas').dispatchEvent(new app.KeyboardEvent('keydown',{key,bubbles:true}));
  const startX = centreX();
  let pannedX;
  await rescan('pan during a zoom', () => {
    byId('zoom-in').click();
    arrow('ArrowRight');
    pannedX = centreX();
  });
  if (pannedX <= startX || centreX() !== pannedX) throw Error('Zoom animation discarded the keyboard pan');
  await rescan('zoom back after panning', () => byId('zoom-out').click());
  await rescan('pan back at the original scale', () => arrow('ArrowLeft'));
  if (centreX() !== startX) throw Error('Panning back did not restore the original map centre');

  const dungeon = frame.contentDocument.querySelector('[data-kind="VANILLA_SPAWNER_DUNGEON"] input');
  if (!dungeon || dungeon.checked) throw new Error('Expected spawner dungeons to start disabled');
  dungeon.click();
  await until('dungeon failure', () => byId('progress').hidden && byId('toast').textContent === 'Dungeon fixture unavailable');
  if (count(currentRow()) !== expected || byId('count').textContent !== beforeFreeze) throw new Error('Dungeon failure erased ordinary structures');
  byId('freeze-render').click();
  byId('show-structures').click();
  await until('hidden failed structure layer', () => byId('marker-error').hidden && byId('retry-map').hidden);
  byId('show-structures').click();
  await until('restored structure failure', () => !byId('retry-map').hidden && byId('marker-error').textContent === 'Dungeon fixture unavailable');
  byId('freeze-render').click();
  await checkComputePreferences();
  await checkRegistryRecovery();
  await checkPackDimensionConfig();
  await checkHistoryAndDiskTiles();
  await checkTileStorageBoundaries();
  await checkStartupRecovery(until);
  const {checkFluidPixels}=await import('./fluid-frame.mjs');
  checkFluidPixels();
  if(location.search==='?webgpu')await checkWebGpuMineshafts();
}

try {
  await run();
  await fetch('/smoke-result', {method:'POST', body:'ok'});
} catch (error) {
  await fetch('/smoke-result', {method:'POST', body:String(error.stack || error)});
}
