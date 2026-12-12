// Cache completed provider replies. The collectors still own filtering, clipping,
// ordering and result limits. Only batches with identical bounds are reusable.
export function createStructureRegionCache({maxRegions = 4096, maxMarkers = 32768, maxBytes = 12*1024*1024} = {}) {
  return createRegionCache({maxRegions, maxMarkers, maxBytes}, false);
}

// Resource records include ore icons and 64 initial amounts per fluid field.
export function createResourceRegionCache({maxRegions = 128, maxMarkers = 32768, maxBytes = 24*1024*1024} = {}) {
  return createRegionCache({maxRegions, maxMarkers, maxBytes}, true);
}

function createRegionCache({maxRegions, maxMarkers, maxBytes}, resources) {
  let regions=new Map(),markerCount=0,usedBytes=0,currentWorld,currentConfig;
  let yieldAt=performance.now()+16;
  function clear(){
    // A provider might finish after a world reset or pack retry.
    regions=new Map();
    markerCount=0;
    usedBytes=0;
  }
  function remove(key){
    const {count,bytes}=regions.get(key);
    markerCount-=count;
    usedBytes-=bytes;
    regions.delete(key);
  }
  async function predict(world,query,signal,compute){
    if(signal?.aborted)throw Error('CANCELLED');
    if(currentWorld!==world||currentConfig!==query.config){
      clear();
      currentWorld=world;
      currentConfig=query.config;
    }
    const {minX,minZ,maxX,maxZ}=query.bounds;
    const key=JSON.stringify([String(query.seed),query.dimension,query.mode,query.structureGroup,
      minX,minZ,maxX,maxZ,[...new Set(query.excludedKinds)].sort(),query.includeTerrainStatus === true]);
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
    const reply = await compute();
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
    const bytes = regionBytes(key,items,maxBytes,resources) + (wrapped ? 96 : 0);
    if (bytes > maxBytes) return reply;
    // Concurrent misses have independent cancellation and can finish in either order.
    if (regions.has(key)) remove(key);
    regions.set(key,{reply,count:items.length,bytes});
    markerCount+=items.length;
    usedBytes+=bytes;
    while(regions.size>maxRegions||markerCount>maxMarkers||usedBytes>maxBytes)remove(regions.keys().next().value);
    return reply;
  }
  return {predict,clear};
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
