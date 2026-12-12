import {queryRegions} from './query-regions.js';

export const DUNGEON_KIND='VANILLA_SPAWNER_DUNGEON';

// Dedicated small requests let the existing worker schedule biome jobs between scans.
// The normal structure/resource collectors and their export order remain unchanged.
export async function collectDungeonView(request,query,{
  limit=20000,onBatch=()=>{},isCancelled=()=>false,
}={}) {
  const {count,batches}=queryRegions(query.bounds,256,true);
  if(!Number.isInteger(limit)||limit<1)throw new Error('Invalid dungeon limit');
  const check=()=>{if(isCancelled())throw new Error('CANCELLED');};check();
  const items=[],seen=new Set();let scanned=0;
  for(const bounds of batches){
    check();
    const values=await request('predictStructures',{...query,bounds,structureGroup:'dungeons'});check();
    if(!Array.isArray(values))throw new Error('刷怪笼函数返回了无效结果');
    let overflow=false;
    for(const m of values){
      // Ignore unrelated records from older packs which do not understand the group.
      if(m.kind!==DUNGEON_KIND||m.x<bounds.minX||m.x>=bounds.maxX||m.z<bounds.minZ||m.z>=bounds.maxZ)continue;
      const key=`${m.x}:${m.z}:${m.subtype??''}`;
      if(seen.has(key))continue;
      if(items.length===limit){overflow=true;break;}
      seen.add(key);items.push(m);
    }
    scanned++;
    const truncated=overflow||(items.length===limit&&scanned<count);
    onBatch(items,{scanned,total:count,truncated});check();
    if(truncated)return {items,truncated:true};
  }
  return {items,truncated:false};
}
