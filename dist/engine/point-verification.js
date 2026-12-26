import {kinds,markerTypeKey} from './catalog.js';

// One entry per evaluated scenario. An explicit null is a completed trial
// with no generation. Missing data / provider errors never enter this list.
export function rankPointOutcomes(outcomes) {
  const groups=new Map();
  for(const marker of outcomes) {
    const key=marker===null?'none':JSON.stringify([marker.kind,marker.id,marker.subtype,marker.x,marker.y,marker.z]);
    const group=groups.get(key);
    if(group)group.count++;
    else groups.set(key,{marker,count:1});
  }
  // Stable sort keeps provider order for ties.
  return [...groups.values()].sort((a,b)=>b.count-a.count).slice(0,5).map(group=>group.marker);
}

export async function verifyMapPoint(request,world,marker,mode,signal) {
  const {x,z,kind}=marker, bounds={minX:x,minZ:z,maxX:x+1,maxZ:z+1};
  const options={priority:0,signal};
  if(mode==='ORES')
    return request('predictResources',{...world,mode,bounds,verifyPoint:true},options);
  if(kind==='WORLD_SPAWN') {
    const spawn=await request('predictSpawn',world,options);
    if(!Number.isSafeInteger(spawn?.x)||!Number.isSafeInteger(spawn?.z))return null;
    return {basis:spawn.source==='level.dat' || spawn.status==='RECORDED'?'saved':'seed',options:[spawn]};
  }
  const dungeon=kind==='VANILLA_SPAWNER_DUNGEON';
  if(dungeon) {
    // The predictor emits at most one successful attempt per population chunk,
    // at local offsets 8..23. That chunk identifies the same dungeon after a shift.
    bounds.minX=Math.floor((x-8)/16)*16+8; bounds.maxX=bounds.minX+16;
    bounds.minZ=Math.floor((z-8)/16)*16+8; bounds.maxZ=bounds.minZ+16;
  }
  // Keep the parent kind for packs that group several displayed subtypes together.
  const key=markerTypeKey(marker);
  const excludedKinds=Object.keys(kinds).filter(k=>k!==kind && k!==key);
  const query={...world,mode,bounds,excludedKinds,verifyStructure:{kind,subtype:marker.subtype??''}};
  if(dungeon)query.structureGroup='dungeons';
  const rows=await request('predictStructures',query,options);
  if(rows===null || rows===undefined)return null;
  if(!Array.isArray(rows)) {
    if(dungeon && rows.basis==='dungeonUnresolved' && Array.isArray(rows.options) && rows.options.length===0)return rows;
    if(!Array.isArray(rows.options) || !rows.options.length || rows.options.length>5
       || rows.options.some(p=>p!==null && (p?.kind!==kind || !Number.isSafeInteger(p.x) || !Number.isSafeInteger(p.z))))return null;
    return rows;
  }
  const candidates=rows.filter(m=>m.kind===kind && m.x>=bounds.minX && m.x<bounds.maxX
    && m.z>=bounds.minZ && m.z<bounds.maxZ);
  const matches=candidates.filter(m=>m.x===x && m.z===z && (m.subtype??'')===(marker.subtype??'')
    && (marker.y===undefined || m.y===marker.y));
  if(matches.length>1 || (dungeon && !matches.length && candidates.length>1))return null;
  // Vanilla spawners alone use their population chunk as the identity of a shifted attempt.
  const result=matches[0]??(dungeon?candidates[0]:null)??null;
  if(result?.subtype==='LOGICAL_START' && result.source==='Galacticraft 4 compatibility')
    return {basis:'logical',options:[null]};
  if(kind==='STRONGHOLD' && world.dimension==='overworld' && ['RWG','RWG2'].includes(result?.source)
      && result.x%16===0 && result.z%16===0) {
    // Standard Stairs2 geometry, documented in stronghold-investigation-2026-10-13.
    // The portal room is a different component with a variable position.
    return {basis:'stairs',options:[{...result,x:result.x+4,z:result.z+4}]};
  }
  if(world.dimension==='overworld') {
    if(kind==='VILLAGE' || kind==='ROGUELIKE_DUNGEON')
      return result?{basis:kind==='VILLAGE'?'villageSeed':'rogueSeed',options:[result]}:null;
    if(!result && (kind==='THAUMCRAFT_AURA_NODE' || kind==='THAUMCRAFT_ELDRITCH_ALTAR'))return null;
  }
  return {basis:result?.certainty==='TERRAIN_CANDIDATE'?'landmark':'seed',options:[result]};
}
