import {collectStructureView} from './structure-query.js';
import {dungeonSourceBounds} from './query-regions.js';

export const DUNGEON_KIND='VANILLA_SPAWNER_DUNGEON';

// Keep the same centre-first publication and cancellation as other structures.
// A room belongs to its clipped batch even if its source chunk straddles two.
export async function collectDungeonView(request,query,{
  limit=20000,onBatch=()=>{},isCancelled=()=>false,signal,concurrency=1,
}={}) {
  if(!Number.isInteger(limit)||limit<1)throw new Error('Invalid dungeon limit');
  if(concurrency!==1 && concurrency!==2)throw new Error('Invalid dungeon concurrency');
  async function fetchRooms(action,region,options){
    const {bounds}=region;
    if(concurrency===2){
      // Keep every centre rolled by these sources in the shared region cache.
      // No extra chunks are scanned. Clip only when publishing this batch.
      const area=dungeonSourceBounds(bounds);
      region={...region,dungeonSources:area,bounds:{
        minX:Math.max(-30000000,area.minX*16+8),maxX:Math.min(30000000,area.maxX*16+24),
        minZ:Math.max(-30000000,area.minZ*16+8),maxZ:Math.min(30000000,area.maxZ*16+24),
      }};
    }
    const values=await request(action,region,options);
    if(!Array.isArray(values))throw new Error('刷怪笼函数返回了无效结果');
    // Older providers can return unrelated markers for a grouped request.
    return values.filter(m=>m.kind===DUNGEON_KIND && m.x>=bounds.minX && m.x<bounds.maxX
      && m.z>=bounds.minZ && m.z<bounds.maxZ);
  }
  return collectStructureView(fetchRooms,{...query,structureGroup:'dungeons'},{
    limit,signal,isCancelled,concurrency,centreFirst:true,batchSize:256,
    keyOf:m=>`${m.x}:${m.z}:${m.subtype??''}`,
    onBatch:(items,{scanned,total,truncated})=>onBatch(items,{scanned,total,truncated}),
  });
}
