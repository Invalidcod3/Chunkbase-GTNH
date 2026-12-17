import {parseSeed} from './engine/random.js';
import {defaults,validateConfig} from './engine/config.js';
import {modDefaults} from './engine/mod-structures.js';
import {MAP_CENTER_LIMIT, MIN_ZOOM_LEVEL, MAX_ZOOM_LEVEL} from './map-viewport.js';
const legacyPrefix='amidst-view-v1:';
// The archived public packages and the rebuilt standard runtime have identical
// environment.json (including all dimension IDs), but different calibration hashes.
const standardReleaseCaptures=[
  '041af20538180b0c6c3d034f0ce57278aa4502d3f773444f0576e8659aa609f7',
  'c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510',
  '4c3d7e41d9cdfa9dd6c40ec4d04b9728e19e600c5ee56e4e208463acaf2aba4c',
  '0278c1bda9d45bb7884798ec7fe0bdcc0772d03b01ba02b807bc286a7153fd31',
  '87a0d3b6b3242bb24387868d9848860a46dd01ad07ed166bd08fbbcd840331c1',
  'f544f3007a17d8d1e0e25de6a90cb4800511f3bf5f884305ccd1e5609e5ef5fe',
  '21c7dbc073ae721455c32397eb296dc003cfdef3485a4f105799ecc815707782',
  '8f4b9dae96d48f15d4627002da0794db6e5e972b241827b1713030e2326fe49a',
];

// Fetch the two parts of the installation identity together. A 404 can mean an
// older, unversioned site. Network failures must never create a preference key.
export async function readInstallationSettings({timeoutMs=10000}={}) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeoutMs);
  async function read(file) {
    const response=await fetch(new URL(file,import.meta.url),{signal:controller.signal});
    if(response.status===404)return undefined;
    if(!response.ok)throw Error(file);
    return response.json();
  }
  try {
    const [build,environment]=await Promise.all([read('./build-info.json'),read('./environment.json')]);
    if(build===undefined) {
      if(/\/r\/[a-f0-9]{64}\/$/.test(new URL('./',import.meta.url).pathname))return {error:'unavailable'};
    } else {
      if(build?.schemaVersion!==1 || typeof build.type!=='string' || !build.type)return {error:'invalid'};
      if(environment===undefined)return {error:'unavailable'};
      if(['calibrated-static','private-calibrated'].includes(build.type) &&
          (typeof build.environmentId!=='string' || !build.environmentId))return {error:'invalid'};
      // The stock payload always lists every mod setting. Treat a partial object
      // as a broken download, not as an instruction to turn off missing layers.
      if(build.type==='calibrated-static' && standardReleaseCaptures.includes(build.environmentId) &&
          Object.keys(modDefaults).some(key=>!Object.hasOwn(environment?.modStructures??{},key)))return {error:'invalid'};
    }
    // A failed registry request can leave some of these dimensions unknown
    // until the user retries. Reject invalid IDs before starting either world.
    const ids=environment?.dimensionIds;
    if(ids!==undefined && (!ids || typeof ids!=='object' || Array.isArray(ids) ||
        Object.values(ids).some(id=>!Number.isInteger(id)||Math.abs(id)>2147483647)))return {error:'invalid'};
    return {build,environment};
  } catch (error) {
    return {error:controller.signal.aborted?'timeout':error instanceof SyntaxError?'invalid':'unavailable'};
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

// A calibrated build declares the identity of the installed environment. Its
// optional providers and UI defaults can change independently between releases.
export function viewPreferenceStore({directory,build,packs,config,previousGenerator}) {
  const registry=packs.map(p=>[p.id,p.environmentId||p.url]);
  const legacyKey=(entries,defaults)=>legacyPrefix+JSON.stringify(entries)+':'+JSON.stringify(defaults);
  const exact=legacyKey(registry,config);
  const environmentId=build?.schemaVersion===1 && typeof build.environmentId==='string' && build.environmentId;
  const native=build?.schemaVersion===1 && build.type==='native-static';
  const standard=build?.type==='calibrated-static' && standardReleaseCaptures.includes(environmentId);
  const captures=standard ? standardReleaseCaptures : [environmentId];
  // Without a build identity a custom deployment can only be matched exactly.
  const scope=environmentId?[build.type,captures[0]]:native?['native']:['custom',registry,config];
  const key='amidst-view-v2:'+JSON.stringify([directory,...scope]);
  const {oreGenerator,...preOreConfig}=config;
  const aliases=[exact,legacyKey(registry,preOreConfig)];
  if (!environmentId && !native) aliases.unshift('amidst-view-v2:'+JSON.stringify([directory,'custom',registry,preOreConfig]));
  const previous=registry.filter(([id])=>id!=='rwg2-smooth-2.0.9');
  const olderConfig={...preOreConfig,overworldGenerator:previousGenerator??'rwg2-smooth'};
  if(previous.length!==registry.length)aliases.push(legacyKey(previous,olderConfig));
  for(const capture of captures.filter(id=>id!==environmentId)){
    const archived=list=>list.map(([id,v])=>[id,v===environmentId?capture:v]);
    aliases.push(legacyKey(archived(registry),preOreConfig),legacyKey(archived(previous),olderConfig));
  }
  if(native && previous.every(([id])=>id==='rwg2-smooth-2.0.6')) {
    const {overworldGenerator,...alphaDefaults}=preOreConfig;
    aliases.push(legacyKey([],alphaDefaults));
  }
  const entries=new Map(registry);
  function matchesLegacyRegistry(candidate) {
    const end=candidate.indexOf(']:{',legacyPrefix.length);
    if(!candidate.startsWith(legacyPrefix)||end<0)return false;
    try {
      const old=JSON.parse(candidate.slice(legacyPrefix.length,end+1));
      if(!Array.isArray(old)||!old.length||!old.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string')))return false;
      if(environmentId) {
        const shared=old.filter(([id])=>entries.get(id)===environmentId);
        return shared.length>0 && shared.every(([,identity])=>captures.includes(identity));
      }
      // A native v1 key has no build identifier. Require the full set of known
      // providers (in any order) or the supported previous release's registry.
      return native && [registry,previous].some(list=>old.length===list.length &&
        list.every(([id,identity])=>old.some(([oldId,v])=>id===oldId&&identity===v)));
    }catch{return false;}
  }
  return {key,read(storage,dimensions,validateWorldConfig=validateConfig) {
    const read=entry=>readPreferences(storage,entry,dimensions,config,validateWorldConfig);
    const current=read(key);
    // v0.3.1 saved built-in defaults under the public installation key on a
    // failed fetch. Compare normalized configs allowing for editable settings.
    // Never infer missing switches for a custom world.
    if(standard && current && !current.importedConfig && !current.config.modStructures && config.modStructures) {
      const {oreTerrainCheck,...saved}=current.config;
      const fallback=validateWorldConfig({...defaults,overworldGenerator:saved.overworldGenerator,oreGenerator:saved.oreGenerator});
      if(JSON.stringify(saved)===JSON.stringify(fallback)) {
        current.config={...config,...current.config};
        return {value:current,migrated:true};
      }
    }
    if(current)return {value:current,migrated:false};
    for(const alias of aliases){
      const value=read(alias);
      if(value)return {value,migrated:true};
    }
    if(!environmentId&&!native)return null;
    // Old records carry neither a timestamp nor a deployment path. If several
    // valid configurations match, localStorage enumeration cannot rank them.
    let match=null;
    for(let i=0;i<storage.length;i++){
      const candidate=storage.key(i);
      if(!candidate||!matchesLegacyRegistry(candidate))continue;
      const value=read(candidate);
      if(!value)continue;
      if(match)return null;
      match={value,migrated:true};
    }
    return match;
  }};
}

export function readPreferences(storage,key,dimensions,installedConfig,validateWorldConfig=validateConfig){
  try{
    const p=JSON.parse(storage.getItem(key));if(p?.version!==1)return null;
    if(typeof p.seed==='number'&&!Number.isSafeInteger(p.seed))return null;
    p.seed=parseSeed(p.seed);
    if(!dimensions.includes(p.dimension)){
      if(!installedConfig||!dimensions.includes('overworld')||typeof p.dimension!=='string'||
        !Object.hasOwn(p.config?.dimensionIds??{},p.dimension))return null;
      p.dimension='overworld';
    }
    if(!['STRUCTURE','ORES','FLUID'].includes(p.markerMode))return null;
    if (![p.x,p.z].every(v=>Number.isFinite(v) && Math.abs(v)<=MAP_CENTER_LIMIT)) return null;
    if (!Number.isFinite(p.level) || p.level<MIN_ZOOM_LEVEL || p.level>MAX_ZOOM_LEVEL) return null;
    if(!Array.isArray(p.filtered)||p.filtered.length>512||p.filtered.some(v=>typeof v!=='string'||v.length>100))return null;
    if(!p.flags||!['showBiomes','showStructures','grid','inertia','smooth'].every(k=>typeof p.flags[k]==='boolean'))return null;
    const f=p.resourceFilter;
    const b=p.biomeSelection;
    if(b!==undefined && (!b || typeof b.enabled!=='boolean' || typeof b.defaultSelected!=='boolean' || !Array.isArray(b.exceptions) || b.exceptions.length>65535 || b.exceptions.some(k=>typeof k!=='string'||k.length>256)))return null;
    if(f?.excludedIds!==undefined && (!Array.isArray(f.excludedIds)||f.excludedIds.length>4096||f.excludedIds.some(id=>typeof id!=='string'||id.length>256)))return null;
    if(!f||typeof f.text!=='string'||f.text.length>512||typeof f.id!=='string'||f.id.length>256||![f.minimum,f.minY,f.maxY].every(Number.isInteger)||f.minimum<0||f.minimum>429496||f.minY<0||f.maxY>255||f.minY>f.maxY)return null;
    // Keep saved generator and user settings, including imported dimension IDs.
    // Dimensions introduced after this view was saved use the installed IDs.
    if(installedConfig && p.config?.dimensionIds)
      p.config={...p.config,dimensionIds:{...installedConfig.dimensionIds,...p.config.dimensionIds}};
    p.config=validateWorldConfig(p.config);return p;
  }catch{return null;}
}
export function writePreferences(storage,key,p){try{storage.setItem(key,JSON.stringify({version:1,...p}));return true;}catch{return false;}}
