import {parseSeed} from './engine/random.js';
import {defaults,validateConfig} from './engine/config.js';
import {oreGenerator,oreGenerators,overworldGenerators} from './engine/overworld.js';
import {modDefaults} from './engine/mod-structures.js';
import {restoreStructureFilters} from './structure-filters.js';
import {limitResourceText,resourceRangeError} from './resource-filter.js';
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
// The full preview and the public site share calibrated inputs but have always
// used separate storage keys. Only known profiles can bridge calibration IDs.
const standardViewProfile='f0b0327e3bb4f869ea11a8d0d2b46c4001bdaf7e121b7879dc153d5658dd3c02';
const previewCapture='3b35e9964f3df86dfbb7bf5068e85a40f13485ce485d0155523bc3b6ffef9bb9';
function standardRelease(build) {
  return build?.type==='calibrated-static' && (build.viewProfileId===undefined
    ? standardReleaseCaptures.includes(build.environmentId) : build.viewProfileId===standardViewProfile);
}
function standardPreview(build) {
  return build?.type==='private-calibrated' && (build.viewProfileId===undefined
    ? build.environmentId===previewCapture : build.viewProfileId===standardViewProfile);
}
function withoutSelectors({overworldGenerator,oreGenerator,oreTerrainCheck,...world}) {
  return world;
}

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
      if(['calibrated-static','private-calibrated'].includes(build.type)) {
        if(typeof build.environmentId!=='string' || !build.environmentId)return {error:'invalid'};
        if(build.viewProfileId!==undefined && (typeof build.viewProfileId!=='string' ||
            !/^[0-9a-f]{64}$/.test(build.viewProfileId)))return {error:'invalid'};
      }
      // The stock payload always lists every mod setting. Treat a partial object
      // as a broken download, not as an instruction to turn off missing layers.
      if((standardRelease(build)||standardPreview(build)) &&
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
  const standard=environmentId && standardRelease(build);
  const preview=environmentId && standardPreview(build);
  const compatible=standard ? standardReleaseCaptures : preview ? [previewCapture] : [];
  const captures=[...new Set([...compatible,environmentId])];
  const customProfile=environmentId && !standard && !preview && build.viewProfileId;
  // Without a build identity a custom deployment can only be matched exactly.
  const scope=environmentId?[build.type,captures[0]]:native?['native']:['custom',registry,config];
  // The calibration ID covers the engine but not every world setting.
  if(customProfile)scope.push(customProfile);
  const key='amidst-view-v2:'+JSON.stringify([directory,...scope]);
  const preProfile=(standard||preview) && build.viewProfileId && !compatible.includes(environmentId)
    ? 'amidst-view-v2:'+JSON.stringify([directory,build.type,environmentId]) : null;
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
    const read=entry=>readStoredView(storage,entry,dimensions,config,validateWorldConfig);
    const stored=read(key), current=stored?.value;
    // A failed fetch could save the built-ins, while a partial response
    // kept installed IDs and colors but omitted the entire mod section.
    if((standard||preview) && current && !current.importedConfig && !current.config.modStructures && config.modStructures) {
      const {oreTerrainCheck,...saved}=current.config;
      const choices={overworldGenerator:saved.overworldGenerator,oreGenerator:saved.oreGenerator};
      const {modStructures,...partial}=config;
      if([defaults,partial].some(base=>JSON.stringify(saved)===JSON.stringify(validateWorldConfig({...base,...choices})))) {
        current.config={...config,...choices};
        if(oreTerrainCheck!==undefined)current.config.oreTerrainCheck=oreTerrainCheck;
        return {value:current,migrated:true};
      }
    }
    if(current)return stored;
    // Some intermediate standard builds used the current capture ID before
    // profiles existed. Do not claim an imported, incomplete or unrelated
    // installation just because it happens to have the same calibration ID.
    if(preProfile && storage.getItem(key)===null){
      const value=readStoredView(storage,preProfile,dimensions,config,validateWorldConfig,true)?.value;
      if(value)return {value,migrated:true,historyFrom:preProfile};
    }
    for(const alias of aliases){
      const value=read(alias)?.value;
      if(value)return {value,migrated:true};
    }
    if(customProfile || (!environmentId&&!native))return null;
    // Old records carry neither a timestamp nor a deployment path. If several
    // valid configurations match, localStorage enumeration cannot rank them.
    let match=null;
    for(let i=0;i<storage.length;i++){
      const candidate=storage.key(i);
      if(!candidate||!matchesLegacyRegistry(candidate))continue;
      const value=read(candidate)?.value;
      if(!value)continue;
      if(match)return null;
      match={value,migrated:true};
    }
    return match;
  }};
}

// Both registry recovery and a background tab can encounter a newer saved
// world. Only replay edits made on this page since its last clean snapshot.
export function mergeViewEdits(saved, before, current) {
  const result={...saved, flags:{...saved.flags}, config:{...saved.config}, resourceFilter:{...saved.resourceFilter}};
  const copyEdits=(target,initial,active,keys)=>{
    for (const key of keys) if (initial[key]!==active[key]) target[key]=active[key];
  };
  copyEdits(result,before,current,['seed','dimension','markerMode']);
  copyEdits(result.flags,before.flags,current.flags,Object.keys(current.flags));
  // A location and a height interval must each stay together.
  if (['x','z','level'].some(key=>before[key]!==current[key])) {
    const {x,z,level}=current;
    Object.assign(result,{x,z,level});
  }
  if (current.importedConfig && (!before.importedConfig || JSON.stringify(before.config)!==JSON.stringify(current.config))) {
    result.importedConfig=true;
    result.config=current.config;
  } else {
    copyEdits(result.config,before.config,current.config,
      ['overworldGenerator','oreGenerator','oreTerrainCheck','chaosEnabled','chaosSeparation']);
    if(JSON.stringify(before.config.biomeColors)!==JSON.stringify(current.config.biomeColors))
      result.config.biomeColors=current.config.biomeColors;
  }
  const filtered=restoreStructureFilters(saved.filtered);
  for (const kind of before.filtered) if (!current.filtered.includes(kind)) filtered.delete(kind);
  for (const kind of current.filtered) if (!before.filtered.includes(kind)) filtered.add(kind);
  result.filtered=[...filtered];
  const oldSelection=before.biomeSelection, selection=current.biomeSelection;
  if (oldSelection.defaultSelected!==selection.defaultSelected ||
      JSON.stringify(oldSelection.exceptions)!==JSON.stringify(selection.exceptions)) {
    result.biomeSelection=selection;
  } else if (oldSelection.enabled!==selection.enabled) {
    result.biomeSelection={...(saved.biomeSelection ?? selection),enabled:selection.enabled};
  }

  const initial=before.resourceFilter, active=current.resourceFilter;
  copyEdits(result.resourceFilter,initial,active,['text','minimum']);
  if (initial.minY!==active.minY || initial.maxY!==active.maxY)
    Object.assign(result.resourceFilter,{minY:active.minY,maxY:active.maxY});
  // Resource IDs are scoped to a dimension and layer. Native fallback has
  // no catalog from which to select IDs for a different scope.
  if (result.dimension!==saved.dimension || result.markerMode!==saved.markerMode)
    Object.assign(result.resourceFilter,{id:'',excludedIds:[]});
  if (result.dimension===current.dimension && result.markerMode===current.markerMode &&
      (initial.id!==active.id || JSON.stringify(initial.excludedIds)!==JSON.stringify(active.excludedIds)))
    Object.assign(result.resourceFilter,{id:active.id,excludedIds:active.excludedIds??[]});
  return result;
}

export {mergeViewEdits as recoverRegistryView};

// v0.3.1 writes a normalized view without oreGenerator on pagehide. Keep at
// most one override alongside each installation's active view. A history list
// can contain both ore versions, so its newest entry is not a reliable backup.
const oreChoiceKey=key=>'amidst-ore-choice-v1:'+key;
function readOreChoice(storage,key,p) {
  try {
    const choice=JSON.parse(storage.getItem(oreChoiceKey(key)));
    if(choice?.seed===p.seed && choice.dimension===p.dimension &&
        choice.generator===p.config.overworldGenerator && oreGenerators.includes(choice.ores))return choice.ores;
  } catch { /* Optional storage. A malformed override must not hide a view. */ }
}
function rememberOreChoice(storage,key,{seed,dimension,config}) {
  const generator=config?.overworldGenerator, ores=config?.oreGenerator;
  if(!key.startsWith('amidst-view-v2:') || !oreGenerators.includes(ores) || !overworldGenerators.includes(generator))return;
  const backup=oreChoiceKey(key), previous=storage.getItem(backup);
  if(ores===oreGenerator({overworldGenerator:generator})) {
    if(previous!==null)storage.removeItem(backup);
    return;
  }
  const record=JSON.stringify({seed,dimension,generator,ores});
  if(previous!==record)storage.setItem(backup,record);
}

function readStoredView(storage,key,dimensions,installedConfig,validateWorldConfig=validateConfig,matchProfile=false){
  try{
    const p=JSON.parse(storage.getItem(key));if(p?.version!==1)return null;
    if(matchProfile && (p.importedConfig || !installedConfig.modStructures ||
        JSON.stringify(withoutSelectors(p.config))!==JSON.stringify(withoutSelectors(installedConfig))))return null;
    if(typeof p.seed==='number'&&!Number.isSafeInteger(p.seed))return null;
    p.seed=parseSeed(p.seed);
    let migrated=false;
    if(key.startsWith('amidst-view-v2:') && dimensions.includes(p.dimension) && p.config) {
      const backup=readOreChoice(storage,key,p);
      if(!Object.hasOwn(p.config,'oreGenerator')) {
        if(backup)p.config.oreGenerator=backup;
        migrated=true;
      } else {
        // Protect choices saved before the backup existed, even when the
        // user upgrades and rolls back without editing the new page.
        const inferred=oreGenerator({overworldGenerator:p.config.overworldGenerator});
        migrated=(backup??inferred)!==p.config.oreGenerator;
      }
    }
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
    if(!f||typeof f.text!=='string'||typeof f.id!=='string'||f.id.length>256||resourceRangeError(f))return null;
    const text=limitResourceText(f.text);
    if(text!==f.text){f.text=text;migrated=true;}
    // Keep saved generator and user settings, including imported dimension IDs.
    // Dimensions introduced after this view was saved use the installed IDs.
    if(installedConfig && p.config?.dimensionIds)
      p.config={...p.config,dimensionIds:{...installedConfig.dimensionIds,...p.config.dimensionIds}};
    p.config=validateWorldConfig(p.config);
    return {value:p,migrated};
  }catch{return null;}
}
export function readPreferences(...args) {
  return readStoredView(...args)?.value ?? null;
}
export function serializePreferences(p) {
  const f=p.resourceFilter;
  if(typeof f?.text==='string'){
    const text=limitResourceText(f.text);
    if(text!==f.text)p={...p,resourceFilter:{...f,text}};
  }
  return JSON.stringify({version:1,...p});
}
export function writePreferences(storage,key,p){
  try {storage.setItem(key,serializePreferences(p));}
  catch {return false;}
  try {rememberOreChoice(storage,key,p);} catch { /* The main view is already safe. */ }
  return true;
}
