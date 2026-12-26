// Cache completed provider replies. The collectors still own filtering, clipping,
// ordering and result limits. Only identical bounds can skip a provider request.
export function createStructureRegionCache({maxRegions = 4096, maxMarkers = 32768, maxBytes = 12*1024*1024} = {}) {
  return createRegionCache({maxRegions, maxMarkers, maxBytes}, false);
}

// Resource records include ore icons and 64 initial amounts per fluid field.
export function createResourceRegionCache({maxRegions = 128, maxMarkers = 32768, maxBytes = 24*1024*1024} = {}) {
  return createRegionCache({maxRegions, maxMarkers, maxBytes}, true);
}

function createRegionCache({maxRegions, maxMarkers, maxBytes}, resources) {
  let regions=new Map(),markerCount=0,usedBytes=0,currentWorld,currentConfig;
  const roomSources=new Map();
  let yieldAt=performance.now()+16;
  function clear(){
    // A provider might finish after a world reset or pack retry.
    regions=new Map();
    roomSources.clear();
    markerCount=0;
    usedBytes=0;
  }
  function remove(key){
    const {count,bytes}=regions.get(key);
    markerCount-=count;
    usedBytes-=bytes;
    regions.delete(key);
    roomSources.delete(key);
  }
  async function predict(world,query,signal,compute){
    if(signal?.aborted)throw Error('CANCELLED');
    if(currentWorld!==world||currentConfig!==query.config){
      clear();
      currentWorld=world;
      currentConfig=query.config;
    }
    const {minX,minZ,maxX,maxZ}=query.bounds;
    const excluded=[...new Set(query.excludedKinds)].sort();
    const key=JSON.stringify([String(query.seed),query.dimension,query.mode,query.structureGroup,
      minX,minZ,maxX,maxZ,excluded,query.includeTerrainStatus === true]);
    const cached=regions.get(key);
    if(cached){
      regions.delete(key);
      regions.set(key,cached);
      // Worker replies yield to input and painting. A long sequence of local
      // promise resolutions needs its own opportunity to process a new viewport.
      if(performance.now()>=yieldAt){
        yieldAt=performance.now()+16;
        await new Promise(resolve=>setTimeout(resolve,0));
        if(signal?.aborted)throw Error('CANCELLED');
      }
      return cached.reply;
    }
    const active=regions;
    const area=!resources && query.dimension==='overworld' && query.structureGroup==='dungeons'
      && query.config?.overworldGenerator==='rwg2-smooth-291' && query.dungeonSources;
    const scope=area && JSON.stringify([String(query.seed),excluded]);
    const reply = await compute(area ? withDungeonSources(query,roomSources,scope) : query);
    if (signal?.aborted) throw Error('CANCELLED');
    if (active !== regions || !reply || reply.truncated === true) return reply;
    const wrapped = !Array.isArray(reply);
    // Missing terrain providers may recover on a later request. A mismatched
    // ore table is stable within this world/configuration and retains its notice.
    if (wrapped && resources) {
      if (reply.terrainFallback != null && reply.terrainFallback !== 'ore-table') return reply;
      if (Object.keys(reply).some(key => key !== 'items' && key !== 'terrainFallback')) return reply;
    }
    if (wrapped && !resources && (reply.thaumcraftOresEnabled!==true ||
        Object.keys(reply).some(key=>key!=='items' && key!=='thaumcraftOresEnabled'))) return reply;
    const items = wrapped ? reply.items : reply;
    if (!Array.isArray(items) || items.truncated === true || items.length > maxMarkers) return reply;
    yieldAt = performance.now()+16;
    const bytes = regionBytes(key,items,maxBytes,resources) + (wrapped ? 96 : 0)
      + (area ? 160+2*scope.length : 0);
    if (bytes > maxBytes) return reply;
    // Concurrent misses have independent cancellation and can finish in either order.
    if (regions.has(key)) remove(key);
    regions.set(key,{reply,count:items.length,bytes});
    if(area && items.every(m=>m.kind==='VANILLA_SPAWNER_DUNGEON' && Number.isInteger(m.y))){
      // References into the existing LRU only. Bound overlap searches to
      // roughly one worker's 65,536 sources at 16 x 16 chunks per region.
      roomSources.set(key,{area,scope,items});
      if(roomSources.size>256)roomSources.delete(roomSources.keys().next().value);
    }
    markerCount+=items.length;
    usedBytes+=bytes;
    while(regions.size>maxRegions||markerCount>maxMarkers||usedBytes>maxBytes)remove(regions.keys().next().value);
    return reply;
  }
  return {predict,clear};
}

// Send just the relevant coordinates, never terrain, masks or full markers.
// A coverage rectangle with no centres is a completed negative result.
function withDungeonSources(query,rooms,scope){
  const {dungeonSources:area,...request}=query,dungeonReuse=[];
  const {minX,minZ,maxX,maxZ}=query.bounds;
  for(const old of rooms.values()){
    const b=old.area;
    if(old.scope!==scope || b.minX>area.maxX || b.maxX<area.minX || b.minZ>area.maxZ || b.maxZ<area.minZ)continue;
    const centres=old.items.filter(m=>m.x>=minX && m.x<maxX && m.z>=minZ && m.z<maxZ).map(m=>[m.x,m.y,m.z]);
    if(b.minX<=area.minX && b.maxX>=area.maxX && b.minZ<=area.minZ && b.maxZ>=area.maxZ)
      return {...request,dungeonReuse:[{area:b,centres}]};
    dungeonReuse.push({area:b,centres});
  }
  return dungeonReuse.length ? {...request,dungeonReuse} : request;
}

// Estimate UTF-16 strings, field slots and fluid amount arrays. Leave unknown
// nested payloads out of the cache so they cannot bypass the byte budget.
function regionBytes(key,items,limit,resources){
  let bytes=160+2*key.length+80*items.length;
  const icons=resources ? new Map() : null;
  for(const marker of items){
    if(bytes>limit)return bytes;
    if(!marker||typeof marker.kind!=='string'||!Number.isFinite(marker.x)||!Number.isFinite(marker.z))return Infinity;
    for(const name of Object.keys(marker)){
      const value=marker[name],type=typeof value;
      bytes+=24+2*name.length;
      if(type==='string'){
        // Retain a single copy of each PNG per reply, including display
        // variants. Keep charging every field and any read-only copies.
        if(icons && name==='icon'){
          const shared=icons.get(value);
          if(shared!==undefined && Reflect.set(marker,name,shared))continue;
          if(shared===undefined){
            icons.set(value,value);
            bytes+=64;
          }
        }
        bytes+=2*value.length;
      }
      else if (resources && name === 'amounts' && Array.isArray(value) && value.length === 64
          && value.every(Number.isFinite)) bytes += 64 + 8*value.length;
      else if(value!=null&&type!=='number'&&type!=='boolean')return Infinity;
    }
  }
  return bytes;
}
