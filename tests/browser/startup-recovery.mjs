import {viewPreferenceStore} from '/preferences.js';
import {rememberView,recentViews} from '/view-history.js';
import {predictModStructures} from '/engine/mod-structures.js';
import {checkResourceFilters} from './resource-filters.mjs';

const build={schemaVersion:1,type:'calibrated-static',environment:'Fixture',
  environmentId:'c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510'};
const recalibrated={...build,environmentId:'0a6120a6ec5e82c2d339b71b81cb30ef3204fce83c708db07ce6d7e94907e534',
  viewProfileId:'f0b0327e3bb4f869ea11a8d0d2b46c4001bdaf7e121b7879dc153d5658dd3c02'};
const key=viewPreferenceStore({build,packs:[],config:{},directory:'/'}).key;
const preview={...recalibrated,type:'private-calibrated'};
const saved=()=>JSON.parse(localStorage.getItem(key));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// Load the real page with a probe installed before either entry module runs.
// The parent and both windows use the same storage and the normal map Worker.
export async function checkStartupRecovery(until) {
  const html=(await (await fetch('/')).text()).replace('<head>','<head><script>parent.probeStartup(window)</script>');
  const frames=[];
  async function open(fault,installation=build) {
    const frame=document.createElement('iframe'), calls=[];
    const page={fault,calls,attempts:0,registrations:[],frame,el:id=>frame.contentDocument.getElementById(id)};
    const gate=Promise.withResolvers();
    page.release=gate.resolve;
    window.probeStartup=win=>{
      const fetch=win.fetch.bind(win), post=win.Worker.prototype.postMessage;
      win.Worker.prototype.postMessage=function(message,...args) {
        if(message.action==='initPacks')page.registrations.push(message);
        if(page.fault==='delay-retry' && message.action==='retryPacks') {
          page.retryPending=true;
          gate.promise.then(()=>post.call(this,message,...args));
          return;
        }
        if(message.action==='sampleBiomes'||message.action.startsWith('predict'))calls.push(message);
        return post.call(this,message,...args);
      };
      win.fetch=async(url,options)=>{
        if(page.fault==='legacy' && /\/(build-info|environment)\.json$/.test(url.pathname))
          return new win.Response(null,{status:404});
        if(url.pathname?.endsWith('/build-info.json')){
          if(page.fault==='delay-build')await gate.promise;
          if(page.fault==='build')return new win.Response(null,{status:503});
          return win.Response.json(page.fault==='recalibrated'?recalibrated:installation);
        }
        if(url.pathname?.endsWith('/environment.json')){
          page.attempts++;
          if(page.fault==='delay-environment')await gate.promise;
          if(typeof page.fault==='number')return new win.Response(null,{status:page.fault});
          if(page.fault==='bad-json')return new win.Response('{');
          if(page.fault==='invalid')return win.Response.json({schemaVersion:2,modStructures:{lootGamesEnabled:'yes'}});
          if(page.fault==='partial' || page.fault?.distance) {
            const data=await (await fetch(url,options)).json();
            if(page.fault==='partial')delete data.modStructures;
            else data.modStructures.meteoriteDistance=page.fault.distance;
            return win.Response.json(data);
          }
        }
        return fetch(url,options);
      };
    };
    frame.width=640;frame.height=460;
    frame.srcdoc=html;
    document.body.append(frame);
    frames.push(frame);
    await until('startup probe worker directory',()=>page.registrations.length);
    return page;
  }
  const ready=page=>until('restored map and first structure request',()=>page.el('map-loading').hidden &&
    page.calls.some(m=>m.action==='predictStructures'));
  async function failed(page,error,n) {
    await until('startup error '+error,()=>page.attempts===n && !page.el('retry-map').hidden &&
      !page.el('map-loading').querySelector('[data-settings-error="'+error+'"]').hidden);
    if(page.calls.length)throw Error('Computed a map before the installation was ready');
  }
  try {
    localStorage.setItem('amidst-map-disk-cache-v1','off');
    const first=await open(503);
    await failed(first,'unavailable',1);
    first.el('show-grid').click();
    await sleep(400);
    if(saved()||first.calls.length)throw Error('Saved or computed a placeholder configuration');
    for(const [fault,error] of [[404,'unavailable'],['bad-json','invalid'],['invalid','invalid'],['partial','invalid'],['build','unavailable']]){
      first.fault=fault;
      const n=first.attempts+1;
      first.el('retry-map').click();
      await failed(first,error,n);
    }
    first.fault=null;
    first.el('retry-map').click();
    await ready(first);
    const {seed,dimension,config}=first.calls[0].query;
    const bounds={minX:-660,minZ:-1440,maxX:4460,maxZ:1440};
    const points=predictModStructures({seed,dimension,config,bounds});
    const counts=['LOOTGAMES_DUNGEON','TINKERS_SLIME_ISLAND','AE2_METEORITE'].map(k=>points.filter(m=>m.kind===k).length);
    if(counts.join()!=='99,9,30'||!saved()?.flags.grid||!saved().config.modStructures)
      throw Error('Retry lost structure settings or the pending grid choice: '+counts);
    const initial=saved();

    const second=await open(503);
    await failed(second,'unavailable',1);
    first.el('seed').value='9007199254740993';
    first.el('seed-form').requestSubmit();
    first.el('overworld-generator').value='rwg2-smooth';
    first.el('overworld-generator').dispatchEvent(new Event('change',{bubbles:true}));
    await until('first tab saves the active world',()=>saved().seed==='9007199254740993'&&saved().config.overworldGenerator==='rwg2-smooth');
    first.frame.remove();
    second.fault='recalibrated';
    second.el('retry-map').click();
    await ready(second);
    if(second.calls[0].query.seed!=='9007199254740993'||second.calls[0].query.config.overworldGenerator!=='rwg2-smooth')
      throw Error('Recovery ignored a view saved by another tab');
    second.el('settings-open').click();
    if(![...second.el('seed-history').options].some(o=>o.text.startsWith(seed+' · ')))
      throw Error('Recalibration lost the previous seed history');
    second.el('settings-dialog').close();
    const newer=await open(null);
    await ready(newer);
    newer.el('home').click();
    await until('newer page saves the origin',()=>saved()?.x===0);
    const history=()=>Object.keys(localStorage).filter(k=>k.startsWith('amidst-history-v1:'))
      .map(k=>localStorage.getItem(k)).sort().join('\n');
    const beforeClose=history();
    second.el('settings-open').click();
    second.el('settings-dialog').close();
    second.frame.width=704;
    await sleep(450);
    second.frame.remove();
    if(saved()?.x!==0||history()!==beforeClose)throw Error('An idle tab replaced newer coordinates or history');
    const stale=await open(null);
    await ready(stale);
    newer.el('seed').value='1234567890';
    newer.el('seed-form').requestSubmit();
    // The pending edit must flush on pagehide before the debounce timer fires.
    newer.frame.remove();
    const latestHistory=history();
    stale.frame.remove();
    if(saved()?.seed!=='1234567890'||history()!==latestHistory)throw Error('Closing the old tab restored its seed');
    const returned=await open(null);
    await ready(returned);
    if(returned.el('seed').value!=='1234567890'||saved()?.x!==0)throw Error('Reopening lost the latest view');
    returned.el('seed').value='9007199254740993';
    returned.el('seed-form').requestSubmit();
    returned.frame.remove();

    for(const fault of ['delay-build','delay-environment']){
      const page=await open(fault);
      await sleep(350);
      if(page.calls.length)throw Error('The placeholder world was sampled during '+fault);
      page.release();
      await ready(page);
      if(page.calls.some(({query:q})=>q.seed!=='9007199254740993'||q.dimension!=='overworld'
          ||q.config.overworldGenerator!=='rwg2-smooth'||!q.config.modStructures?.lootGamesEnabled))
        throw Error('Wrong world or palette during '+fault);
      page.frame.remove();
    }
    await fetch('/fail-next-registry',{method:'POST'});
    const interrupted=await open('delay-retry');
    await until('unavailable directory',()=>!interrupted.el('retry-map').hidden);
    const threads=interrupted.el('compute-parallelism');
    threads.value='1';
    threads.dispatchEvent(new Event('change'));
    interrupted.el('retry-map').click();
    await until('pending registry broadcast',()=>interrupted.retryPending);
    const workersBefore=interrupted.registrations.length;
    interrupted.calls.length=0;
    threads.value='4';
    threads.dispatchEvent(new Event('change'));
    interrupted.el('home').click();
    await sleep(350);
    if(interrupted.registrations.length!==workersBefore || interrupted.calls.length)
      throw Error('Started a worker or sampled the temporary view during registry installation');
    interrupted.release();
    await until('registry restores the saved world',()=>interrupted.el('map-loading').hidden &&
      interrupted.calls.some(m=>m.action==='sampleBiomes' && m.query.seed==='9007199254740993'));
    if(interrupted.el('overworld-generator').value!=='rwg2-smooth')throw Error('Lost generator on registry recovery');
    if(interrupted.registrations.slice(workersBefore).some(m=>m.error) ||
        interrupted.calls.some(m=>m.query.seed!=='9007199254740993'))throw Error('A helper inherited the failed registry or native view');

    // An intentional import can be identical to the old fallback. The source of
    // this configuration must survive subsequent edits and another page load.
    const win=interrupted.frame.contentWindow, input=interrupted.el('config-file');
    const transfer=new win.DataTransfer();
    transfer.items.add(new win.File(['{"schemaVersion":2}'],'custom.json'));
    input.files=transfer.files;
    input.dispatchEvent(new win.Event('change',{bubbles:true}));
    await until('imported environment persisted',()=>saved()?.importedConfig===true && !saved().config.modStructures);
    interrupted.frame.remove();
    const custom=await open(null);
    await ready(custom);
    if(custom.calls[0].query.config.modStructures || !saved().importedConfig)
      throw Error('The fallback repair rewrote an imported environment');
    custom.frame.remove();

    const previous=saved();
    await checkResourceFilters({open,until,saved,key,previous});
    localStorage.setItem(key,JSON.stringify({...previous,dimension:'overworld',markerMode:'ORES'}));
    const oreView=await open(null);
    await until('resource textures on a saved ore layer',()=>oreView.el('marker-mode').value==='ORES' &&
      oreView.el('resource-filters').querySelector('img')?.naturalWidth===32);
    oreView.frame.remove();
    localStorage.setItem(key,JSON.stringify(previous));

    // A registry outage starts with a native view. A display edit there must
    // not replace the user's world or the settings from an imported file.
    previous.config.dimensionIds.fixture_planet=123;
    Object.assign(previous,{dimension:'fixture_planet',x:-318,z:734,level:-4,markerMode:'ORES'});
    previous.resourceFilter.excludedIds=['saved-ore'];
    previous.flags.grid=false;
    await fetch('/fail-next-registry',{method:'POST'});
    const edited=await open(null);
    await until('native view before a display edit',()=>edited.el('map-loading').hasAttribute('data-failed'));
    // Simulate the latest view arriving from another tab while this one waits.
    localStorage.setItem(key,JSON.stringify(previous));
    edited.el('show-grid').click();
    await sleep(400);
    if(JSON.stringify(saved())!==JSON.stringify(previous))throw Error('Saved the temporary native view before registry recovery');
    edited.calls.length=0;
    edited.el('retry-map').click();
    await until('registry recovery after a grid edit',()=>edited.el('map-loading').hidden && edited.calls.some(m=>m.action==='sampleBiomes'));
    const after=saved();
    const sample=edited.calls.findLast(m=>m.action==='sampleBiomes').query;
    if(after.seed!==previous.seed || after.dimension!==previous.dimension || !after.importedConfig ||
        after.config.dimensionIds.fixture_planet!==123 || !after.flags.grid || after.x!==-318 || after.z!==734 ||
        after.level!==-4 || after.resourceFilter.excludedIds.join()!=='saved-ore' || edited.el('marker-mode').value!=='ORES' ||
        sample.seed!==previous.seed || sample.dimension!==previous.dimension ||
        sample.config.dimensionIds.fixture_planet!==123 || sample.config.modStructures)
      throw Error('Registry recovery after a grid edit: '+JSON.stringify({seed:after.seed,dimension:after.dimension,
        grid:after.flags.grid,imported:!!after.importedConfig,planet:after.config.dimensionIds.fixture_planet,worker:sample.dimension}));
    edited.frame.remove();

    await fetch('/fail-next-registry',{method:'POST'});
    const switched=await open(null);
    await until('native view for import',()=>switched.el('map-loading').hasAttribute('data-failed'));
    const owner=switched.frame.contentWindow;
    switched.el('seed').value='-9007199254740997';
    switched.el('dimension').value='moon';
    switched.el('dimension').dispatchEvent(new owner.Event('change',{bubbles:true}));
    const file=switched.el('config-file'), imported=new owner.DataTransfer();
    imported.items.add(new owner.File([JSON.stringify({schemaVersion:2,oreGenerator:'gt-2.8.4',
      dimensionIds:{moon:55,fixture_planet:456,unregistered:789}})],'import.json'));
    file.files=imported.files;
    file.dispatchEvent(new owner.Event('change',{bubbles:true}));
    await until('import during the outage',()=>switched.el('ore-generator').value==='gt-2.8.4');
    switched.el('retry-map').click();
    await until('registry recovery after an import',()=>switched.el('map-loading').hidden);
    const latest=saved();
    if(latest.seed!=='-9007199254740997' || latest.dimension!=='moon' || !latest.importedConfig ||
        latest.config.oreGenerator!=='gt-2.8.4' || latest.resourceFilter.excludedIds.length ||
        latest.config.dimensionIds.moon!==55 || latest.config.dimensionIds.fixture_planet!==456 ||
        'unregistered' in latest.config.dimensionIds)
      throw Error('Registry recovery lost the new world or imported dimension IDs: '+JSON.stringify(latest.config.dimensionIds));
    switched.frame.remove();
    const reopened=await open(null);
    await until('reload imported world',()=>reopened.el('map-loading').hidden && reopened.calls.some(m=>m.action==='sampleBiomes'));
    const reloaded=reopened.calls.find(m=>m.action==='sampleBiomes').query;
    if(reloaded.seed!==latest.seed || reloaded.dimension!=='moon' || reloaded.config.dimensionIds.fixture_planet!==456)
      throw Error('The imported world did not survive a reload');
    reopened.frame.remove();

    const previewKey=viewPreferenceStore({build:preview,packs:[],config:{},directory:'/'}).key;
    const localView=()=>JSON.parse(localStorage.getItem(previewKey));
    const unmarked=viewPreferenceStore({build:{...preview,viewProfileId:undefined},packs:[],config:{},directory:'/'}).key;
    localStorage.setItem(unmarked,JSON.stringify(initial));
    rememberView(localStorage,unmarked,{...initial,seed:'-9911'});
    const local=await open('partial',preview);
    await failed(local,'invalid',1);
    local.el('show-grid').click();
    if(localView())throw Error('The incomplete preview was saved');
    local.fault=null;
    local.el('retry-map').click();
    await ready(local);
    const complete=localView();
    local.frame.remove();
    if(!complete?.config.modStructures || !complete.flags.grid ||
        !recentViews(localStorage,previewKey).some(item=>item.seed==='-9911'))throw Error('The preview failed to recover its view and history');
    delete complete.config.modStructures;
    for(const importedConfig of [false,true]){
      localStorage.setItem(previewKey,JSON.stringify({...complete,importedConfig}));
      const restored=await open(null,preview);
      await ready(restored);
      const query=restored.calls[0].query;
      const markers=predictModStructures({...query,bounds});
      const totals=['LOOTGAMES_DUNGEON','TINKERS_SLIME_ISLAND','AE2_METEORITE'].map(k=>markers.filter(m=>m.kind===k).length);
      if(totals.join()!==(importedConfig?'0,0,0':'99,9,30') || !!localView().config.modStructures===importedConfig)
        throw Error('Preview repair ignored the configuration source: '+totals);
      restored.frame.remove();
    }

    for(const [distance,letter,expected] of [[701,'a',29],[901,'b',17]]){
      const info={...preview,viewProfileId:letter.repeat(64)};
      const customKey=viewPreferenceStore({build:info,packs:[],config:{},directory:'/'}).key;
      const custom=await open({distance},info);
      await ready(custom);
      if(recentViews(localStorage,customKey).length || custom.calls[0].query.config.modStructures.meteoriteDistance!==distance)
        throw Error('A different calibrated profile supplied world settings or history');
      custom.el('seed').value='9007199254740993';
      custom.el('seed-form').requestSubmit();
      const active=()=>JSON.parse(localStorage.getItem(customKey));
      await until('saved custom environment '+distance,()=>active()?.seed==='9007199254740993');
      const markers=predictModStructures({...active(),bounds});
      if(markers.filter(m=>m.kind==='AE2_METEORITE').length!==expected)throw Error('Wrong AE2 candidates for '+distance);
      custom.frame.remove();
    }
    const legacy=await open('legacy');
    await ready(legacy);
    if(legacy.calls[0].query.config.dimensionIds.fixture_planet!==92 || legacy.calls[0].query.config.modStructures)
      throw Error('Legacy site without metadata did not use the built-in configuration and registered dimensions');
  } finally {
    for(const frame of frames)frame.remove();
    delete window.probeStartup;
  }
}
