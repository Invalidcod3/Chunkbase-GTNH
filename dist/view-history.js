import {parseSeed} from './engine/random.js';
import {overworldGenerators,oreGenerator,oreGenerators} from './engine/overworld.js';
import {MAP_CENTER_LIMIT,MAX_ZOOM_LEVEL,MIN_ZOOM_LEVEL} from './map-viewport.js';

const limit = 12;
const prefix = scope => 'amidst-history-v1:'+JSON.stringify(scope)+':';
function identity(entry) {
  const key=[entry.seed,entry.dimension,entry.generator];
  // Keep old history keys valid and avoid duplicating an existing view.
  if (entry.oreGenerator && entry.oreGenerator!==oreGenerator({overworldGenerator:entry.generator}))
    key.push(entry.oreGenerator);
  return JSON.stringify(key);
}

function valid(entry) {
  try {
    return typeof entry?.seed==='string' && entry.seed.length<=20 && parseSeed(entry.seed)===entry.seed
      && typeof entry.dimension==='string' && /^[a-z][a-z0-9_]{0,63}$/.test(entry.dimension) && overworldGenerators.includes(entry.generator)
      && (entry.oreGenerator===undefined || oreGenerators.includes(entry.oreGenerator))
      && [entry.x,entry.z].every(n=>Number.isFinite(n) && Math.abs(n)<=MAP_CENTER_LIMIT)
      && Number.isFinite(entry.level) && entry.level>=MIN_ZOOM_LEVEL && entry.level<=MAX_ZOOM_LEVEL
      && Number.isFinite(entry.time);
  } catch { return false; }
}

function storedViews(storage,scope) {
  const entries = [], start = prefix(scope);
  for (let i=0;i<storage.length;i++) {
    const key = storage.key(i);
    if (!key?.startsWith(start)) continue;
    try {
      const entry = JSON.parse(storage.getItem(key));
      if (valid(entry) && key===start+identity(entry)) entries.push(entry);
    } catch { /* An unavailable record does not hide the other worlds. */ }
  }
  return entries.sort((a,b)=>b.time-a.time);
}

export function recentViews(storage,scope) {
  return storedViews(storage,scope).slice(0,limit);
}

// A pre-profile installation may have history under its calibration ID.
// Keep original timestamps and leave both the source and any newer list alone.
export function copyViewHistory(storage,from,to) {
  if(recentViews(storage,to).length)return;
  const start=prefix(to);
  for(const entry of recentViews(storage,from))
    storage.setItem(start+identity(entry),JSON.stringify(entry));
}

export function rememberView(storage,scope,{seed,dimension,x,z,level,config}) {
  const entry = {seed,dimension,x,z,level,generator:config.overworldGenerator,time:Date.now()};
  if (config.oreGenerator!==undefined) entry.oreGenerator=config.oreGenerator;
  if (!valid(entry)) return;
  const start = prefix(scope);
  const previous = recentViews(storage,scope);
  entry.time = Math.max(entry.time,(previous[0]?.time ?? 0)+1);
  // One key per world view keeps other tabs' history entries independent.
  storage.setItem(start+identity(entry),JSON.stringify(entry));
  if (previous.length===limit) {
    for (const old of storedViews(storage,scope).slice(limit)) storage.removeItem(start+identity(old));
  }
}
