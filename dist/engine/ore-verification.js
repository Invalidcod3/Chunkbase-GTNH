import {replaySeed,replayCounts} from '../data/ore-verification-replays.js';
import {rankPointOutcomes} from './point-verification.js';

let maskSeed;
async function terrainProbe(q,seed,biome) {
  if(q.dimension==='nether') {
    const {createNetherOreTerrain}=await import('./nether-ore-terrain.js');
    return createNetherOreTerrain(seed).rockCount;
  }
  if(q.dimension==='overworld') {
    // Replay the terrain and caves in a separate engine from normal map jobs.
    // Solid blocks approximate GT hosts (surface soil can also be solid).
    const engine=await import('../packs/rwg2-209/selection.js?ore-verification');
    const chunks=new Map();
    engine.configure(seed);maskSeed=seed;
    return (x,z,lo,hi)=>{
      const cx=Math.floor(x/16),cz=Math.floor(z/16),key=cx+','+cz;
      if(!chunks.has(key)) {
        if(maskSeed!==seed){engine.configure(seed);maskSeed=seed;}
        chunks.set(key,Uint8Array.from(engine.mask(cx,cz)));
      }
      const blocks=chunks.get(key),column=((x&15)*16+(z&15))*256;
      let count=0;
      for(let y=Math.max(0,lo);y<=Math.min(hi,255);y++)if(blocks[column+y]===0)count++;
      return count;
    };
  }
  const height=(await biome?.oreTerrainSampler?.(q))?.column;
  if(!height)return null;
  const heights=new Map();
  return (x,z,lo,hi)=>{
    const key=x+','+z;
    if(!heights.has(key))heights.set(key,Math.floor(height(x,z)));
    return Math.max(0,Math.min(hi,heights.get(key))-lo+1);
  };
}

function viable(draw,left,top,rocks) {
  const x0=Math.max(draw.west,left+2), x1=Math.min(draw.east,left+18);
  const z0=Math.max(draw.north,top+2), z1=Math.min(draw.south,top+18);
  if(x0>=x1 || z0>=z1)return rocks(left+7,top+9,draw.base,draw.base+8)>=5;
  // Approximate the in-vein placement pass at the centre and corners of the
  // overlap. The raw terrain cannot replay carving or per-block replacement.
  for(const x of [Math.floor((x0+x1-1)/2),x0,x1-1])
    for(const z of [Math.floor((z0+z1-1)/2),z0,z1-1])
      if(rocks(x,z,draw.base-1,draw.base+7)>0)return true;
  return false;
}

export async function verifyOreOrders({q,seed,id,x,z,signal,biome,candidate,yieldTask,standard,displayForId}) {
  const check=()=>{if(signal?.aborted)throw Error('CANCELLED');};
  check();
  if(standard && seed===replaySeed && (q.dimension!=='twilight' || biome?.defaultOreMap)) {
    const counts=replayCounts[id+'/'+x+'/'+z];
    if(counts) {
      const trials=[];
      for(const [key,n] of Object.entries(counts)) {
        const marker=key==='NoOresInVein'?null:displayForId(key);
        if(marker===undefined)throw Error('矿脉对照表与资源包不匹配');
        for(let i=0;i<n;i++)trials.push(marker);
      }
      return {basis:trials.length===25?'observed':'observedPartial',options:rankPointOutcomes(trials)};
    }
  }
  const rocks=await terrainProbe(q,seed,biome);
  check();
  if(!rocks)return undefined;
  const draws=[],trials=[];
  let deadline=performance.now()+16;
  for(let dz=-2;dz<=2;dz++) {
    for(let dx=-2;dx<=2;dx++) {
      let outcome=null;
      for(let i=0;i<8;i++) {
        const draw=draws[i]??=candidate(i);
        if(viable(draw,x-8+dx*16,z-8+dz*16,rocks)){outcome=draw.marker;break;}
      }
      trials.push(outcome);
      if(performance.now()>=deadline){await yieldTask();check();deadline=performance.now()+16;}
    }
  }
  return {basis:'terrain',options:rankPointOutcomes(trials)};
}
