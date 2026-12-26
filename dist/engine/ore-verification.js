import {replaySeed,replayCounts} from '../data/ore-verification-replays.js';
import {rankPointOutcomes} from './point-verification.js';
import {biomeByIndex} from './catalog.js';
import {clipBiomeQuery} from './biome-query.js';
import {loadOptionalOreTerrain} from './prospecting.js';
import {XstrRandom} from './random.js';

async function terrainProbe(q,seed,biome,getBiomeProvider,signal) {
  if(q.dimension==='nether') {
    const {createNetherOreTerrain}=await import('./nether-ore-terrain.js');
    const terrain=createNetherOreTerrain(seed);
    // A probe is at local (7,9) in each possible first chunk. Sample those
    // 25 biome positions together, including where a vein spans a biome edge.
    const grid=clipBiomeQuery({...q,x:q.bounds.minX-33,z:q.bounds.minZ-31,step:16,width:5,height:5})?.query;
    let biomes;
    if(grid && getBiomeProvider) {
      try {
        const provider=await getBiomeProvider();
        biomes=await provider?.sampleBiomes?.(grid,{signal});
      } catch {
        if(signal?.aborted)throw Error('CANCELLED');
        // The base rock estimate is still usable when the optional pack fails.
        return {rocks:terrain.rockCount};
      }
    }
    if(!biomes)return {rocks:terrain.rockCount};
    const {createCaveColumns}=await import('./nether-ore-caves.js');
    const caveColumn=createCaveColumns(seed,terrain.solidColumn);
    return {rocks:terrain.rockCount,hostColumn(x,z,base) {
      const col=(x-grid.x)/16,row=(z-grid.z)/16;
      const name=col>=0 && row>=0 && col<grid.width && row<grid.height
        ? biomeByIndex(biomes[row*grid.width+col])?.en : undefined;
      return terrain.hasHostColumn(x,z,base,name,caveColumn);
    }};
  }
  if(q.dimension==='overworld')
    return loadOptionalOreTerrain(()=>biome?.oreHostProbe?.(q),signal);
  const sampler=await biome?.oreTerrainSampler?.(q);
  const height=sampler?.column;
  if(!height)return null;
  const heights=new Map();
  return {hasDeadrock:sampler.hasDeadrock,soilDepth:3,rocks(x,z,lo,hi) {
    const key=x+','+z;
    if(!heights.has(key))heights.set(key,Math.floor(height(x,z)));
    return Math.max(0,Math.min(hi,heights.get(key))-lo+1);
  }};
}

function placesInSmallOverlap(draw,dx,dz,x0,x1,z0,z1,rocks) {
  const random=new XstrRandom(draw.placementState);
  const distance=Math.floor(Math.sqrt(2+dx*dx+dz*dz));
  const density=Math.max(1,Math.floor(draw.density/distance));
  const bound=(offset)=>Math.max(1,Math.floor(offset/density));
  const selected=(zBound,xBound)=>random.nextInt(zBound)===0 || random.nextInt(xBound)===0;
  for(let layer=0;layer<9;layer++) {
    const y=draw.base-1+layer;
    for(let x=x0;x<x1;x++) {
      const xBound=bound(Math.max(x-draw.west,draw.east-x));
      for(let z=z0;z<z1;z++) {
        const zBound=bound(Math.max(z-draw.north,draw.south-z));
        // Preserve GT's short-circuit order: each eligible material draws its own rolls.
        const place=(layer>=5 && selected(zBound,xBound))
          || (layer>=3 && layer<=6 && selected(zBound,xBound))
          || (layer<=3 && selected(zBound,xBound))
          || (random.nextInt(7)===0 && selected(zBound,xBound));
        if(place && rocks(x,z,y,y)>0)return true;
      }
    }
  }
  return false;
}

function placementTest(draw,left,top,dx,dz,{rocks,hostColumn,soilDepth}) {
  const x0=Math.max(draw.west,left+2), x1=Math.min(draw.east,left+18);
  const z0=Math.max(draw.north,top+2), z1=Math.min(draw.south,top+18);
  if(x0>=x1 || z0>=z1) {
    if(hostColumn)return {accepted:hostColumn(left+7,top+9,draw.base)};
    const count=rocks(left+7,top+9,draw.base,draw.base+8);
    // Only marginal Twilight columns can lose the five-block minimum when
    // the alternative estimate discounts three surface blocks.
    const accepted=count>=5;
    if(soilDepth && accepted && count-soilDepth<5)return {accepted,replay:()=>false};
    return {accepted};
  }
  // Only calibrated Nether draws have a density. Defer the extra rolls until
  // the original ranking is known to have a free slot.
  const replay=draw.density && (x1-x0)*(z1-z0)<=16
    ? ()=>placesInSmallOverlap(draw,dx,dz,x0,x1,z0,z1,rocks) : undefined;
  for(const x of [Math.floor((x0+x1-1)/2),x0,x1-1])
    for(const z of [Math.floor((z0+z1-1)/2),z0,z1-1])
      if(rocks(x,z,draw.base-1,draw.base+7)>0)return {accepted:true,replay};
  return {accepted:false,replay};
}

export async function verifyOreOrders({q,seed,id,x,z,signal,biome,getBiomeProvider,candidate,yieldTask,standard,displayForId}) {
  const check=()=>{if(signal?.aborted)throw Error('CANCELLED');};
  check();
  if(standard && seed===replaySeed && (q.dimension==='nether' || biome?.defaultOreMap===true)) {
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
  const probe=await terrainProbe(q,seed,biome,getBiomeProvider,signal);
  check();
  if(!probe)return undefined;
  const draws=[],checksByChunk=[];
  let deadline=performance.now()+16;
  async function evaluate(previous) {
    const trials=previous ? previous.slice() : [];
    for(let chunk=0;chunk<25;chunk++) {
      const checks=checksByChunk[chunk]??=[];
      // Only rerun first chunks whose original draws can change.
      if(previous && !checks.some(test=>test.replay))continue;
      const dx=chunk%5-2,dz=Math.floor(chunk/5)-2;
      trials[chunk]=null;
      for(let i=0;i<8;i++) {
        const draw=draws[i]??=candidate(i);
        const test=checks[i]??=placementTest(draw,x-8+dx*16,z-8+dz*16,dx,dz,probe);
        const accepted=previous && test.replay ? test.replay() : test.accepted;
        if(accepted) {
          trials[chunk]=draw.marker;
          break;
        }
      }
      if(performance.now()>=deadline){await yieldTask();check();deadline=performance.now()+16;}
    }
    return trials;
  }
  const trials=await evaluate();
  // A successful invisible candidate has no marker; null means no vein was placed.
  if(trials.includes(undefined))return null;
  const options=rankPointOutcomes(trials),originalCount=options.length;
  // Deadrock can prevent all eight placements. Keep the original choices:
  // even a highlands centre can contain a vein near a biome boundary.
  const twilight=q.dimension==='twilight';
  const deadrock=twilight && originalCount<5 && !options.includes(null) && probe.hasDeadrock?.(x,z);
  if(deadrock)options.push(null);
  if((q.dimension==='nether'||twilight) && options.length<5) {
    const alternatives=rankPointOutcomes((await evaluate(trials)).filter(marker=>marker!==undefined));
    for(const alternative of alternatives) {
      // Ore options share a coordinate. null is the no-generation outcome.
      if(!options.some(marker=>marker?.id===alternative?.id))options.push(alternative);
      if(options.length===5)break;
    }
  }
  const supplementalCount=options.length-originalCount;
  if(supplementalCount && twilight) {
    const supplementalSource=deadrock ? (supplementalCount===1?'deadrock':'deadrockAndSoil') : 'soil';
    return {basis:'terrain',options,supplementalCount,supplementalSource};
  }
  return supplementalCount ? {basis:'terrain',options,supplementalCount} : {basis:'terrain',options};
}
