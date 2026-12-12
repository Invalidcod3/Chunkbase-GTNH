import {viewPreferenceStore} from '/preferences.js';
import {predictModStructures} from '/engine/mod-structures.js';

const build={schemaVersion:1,type:'calibrated-static',environment:'Fixture',
  environmentId:'c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510'};
const key=viewPreferenceStore({build,packs:[],config:{},directory:'/'}).key;
const saved=()=>JSON.parse(localStorage.getItem(key));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// Load the real page with a probe installed before either entry module runs.
// The parent and both windows use the same storage and the normal map Worker.
export async function checkStartupRecovery(until) {
  const html=(await (await fetch('/')).text()).replace('<head>','<head><script>parent.probeStartup(window)</script>');
  const frames=[];
  async function open(fault) {
    const frame=document.createElement('iframe'), calls=[];
    const page={fault,calls,attempts:0,frame,el:id=>frame.contentDocument.getElementById(id)};
    const gate=Promise.withResolvers();
    page.release=gate.resolve;
    window.probeStartup=win=>{
      const fetch=win.fetch.bind(win), post=win.Worker.prototype.postMessage;
      win.Worker.prototype.postMessage=function(message,...args) {
        if(message.action==='initPacks')page.registered=true;
        if(message.action==='sampleBiomes'||message.action.startsWith('predict'))calls.push(message);
        return post.call(this,message,...args);
      };
      win.fetch=async(url,options)=>{
        if(page.fault==='legacy' && /\/(build-info|environment)\.json$/.test(url.pathname))
          return new win.Response(null,{status:404});
        if(url.pathname?.endsWith('/build-info.json')){
          if(page.fault==='delay-build')await gate.promise;
          if(page.fault==='build')return new win.Response(null,{status:503});
          return win.Response.json(build);
        }
        if(url.pathname?.endsWith('/environment.json')){
          page.attempts++;
          if(page.fault==='delay-environment')await gate.promise;
          if(typeof page.fault==='number')return new win.Response(null,{status:page.fault});
          if(page.fault==='bad-json')return new win.Response('{');
          if(page.fault==='invalid')return win.Response.json({schemaVersion:2,modStructures:{lootGamesEnabled:'yes'}});
        }
        return fetch(url,options);
      };
    };
    frame.width=640;frame.height=460;
    frame.srcdoc=html;
    document.body.append(frame);
    frames.push(frame);
    await until('startup probe worker directory',()=>page.registered);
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
    for(const [fault,error] of [[404,'unavailable'],['bad-json','invalid'],['invalid','invalid'],['build','unavailable']]){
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

    const second=await open(503);
    await failed(second,'unavailable',1);
    first.el('seed').value='9007199254740993';
    first.el('seed-form').requestSubmit();
    first.el('overworld-generator').value='rwg2-smooth';
    first.el('overworld-generator').dispatchEvent(new Event('change',{bubbles:true}));
    await until('first tab saves the active world',()=>saved().seed==='9007199254740993'&&saved().config.overworldGenerator==='rwg2-smooth');
    first.frame.remove();
    second.fault=null;
    second.el('retry-map').click();
    await ready(second);
    if(second.calls[0].query.seed!=='9007199254740993'||second.calls[0].query.config.overworldGenerator!=='rwg2-smooth')
      throw Error('Recovery ignored a view saved by another tab');
    second.frame.remove();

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
    const interrupted=await open(null);
    await until('unavailable directory',()=>!interrupted.el('retry-map').hidden);
    interrupted.el('retry-map').click();
    await until('registry restores the saved world',()=>interrupted.el('map-loading').hidden &&
      interrupted.calls.some(m=>m.action==='sampleBiomes' && m.query.seed==='9007199254740993'));
    if(interrupted.el('overworld-generator').value!=='rwg2-smooth')throw Error('Lost generator on registry recovery');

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

    const legacy=await open('legacy');
    await ready(legacy);
    if(legacy.calls[0].query.config.dimensionIds.fixture_planet!==92 || legacy.calls[0].query.config.modStructures)
      throw Error('Legacy site without metadata did not use the built-in configuration and registered dimensions');
  } finally {
    for(const frame of frames)frame.remove();
    delete window.probeStartup;
  }
}
