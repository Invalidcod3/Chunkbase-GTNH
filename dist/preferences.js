import {parseSeed} from './engine/random.js';
import {validateConfig} from './engine/config.js';
import {MAP_CENTER_LIMIT, MIN_ZOOM_LEVEL, MAX_ZOOM_LEVEL} from './map-viewport.js';
const legacyPrefix='amidst-view-v1:';
// The archived public packages and the rebuilt standard runtime have identical
// environment.json (including all dimension IDs), but different calibration hashes.
const standardReleaseCaptures=[
  '041af20538180b0c6c3d034f0ce57278aa4502d3f773444f0576e8659aa609f7',
  'c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510',
];

// A calibrated build declares the identity of the installed environment. Its
// optional providers and UI defaults can change independently between releases.
export function viewPreferenceStore({directory,build,packs,config,previousGenerator}) {
  const registry=packs.map(p=>[p.id,p.environmentId||p.url]);
  const legacyKey=(entries,defaults)=>legacyPrefix+JSON.stringify(entries)+':'+JSON.stringify(defaults);
  const exact=legacyKey(registry,config);
  const environmentId=build?.schemaVersion===1 && typeof build.environmentId==='string' && build.environmentId;
  const native=build?.schemaVersion===1 && build.type==='native-static';
  const captures=build?.type==='calibrated-static' && standardReleaseCaptures.includes(environmentId)
    ?standardReleaseCaptures:[environmentId];
  // Without a build identity a custom deployment can only be matched exactly.
  const scope=environmentId?[build.type,captures[0]]:native?['native']:['custom',registry,config];
  const key='amidst-view-v2:'+JSON.stringify([directory,...scope]);
  const aliases=[exact];
  const previous=registry.filter(([id])=>id!=='rwg2-smooth-2.0.9');
  const olderConfig={...config,overworldGenerator:previousGenerator??'rwg2-smooth'};
  if(previous.length!==registry.length)aliases.push(legacyKey(previous,olderConfig));
  for(const capture of captures.filter(id=>id!==environmentId)){
    const archived=list=>list.map(([id,v])=>[id,v===environmentId?capture:v]);
    aliases.push(legacyKey(archived(registry),config),legacyKey(archived(previous),olderConfig));
  }
  if(native && previous.every(([id])=>id==='rwg2-smooth-2.0.6')) {
    const {overworldGenerator,...alphaDefaults}=config;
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
  return {key,read(storage,dimensions,validateWorldConfig) {
    const read=entry=>readPreferences(storage,entry,dimensions,config,validateWorldConfig);
    const current=read(key);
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
