import {JavaRandom,long,parseSeed} from './random.js';
import {validateBounds} from './native.js';
import {dungeonExclusionMask} from './dungeon-neighbours.js';
import {useSmallWorkerCache} from '../device-budget.js';

const attemptHeightBound = 128;
const roofOffset = 4;
const candidateMaskHeight = attemptHeightBound + roofOffset;
const maskBytesPerColumn = Math.ceil(candidateMaskHeight / 4);

function candidateMaterial(value) {
  // Match the old Uint8 conversion. Only solid (0) and air (1) have distinct tests.
  return Math.min(value & 255, 2);
}

export function packDungeonCandidateMask(raw) {
  if (raw?.length !== 65536) throw new Error('洞穴函数返回了不完整的区块');
  const packed = new Uint8Array(256 * maskBytesPerColumn);
  let dst = 0;
  for (let column = 0; column < 256; column++) {
    const base = column * 256;
    for (let y = 0; y < candidateMaskHeight; y += 4) {
      const i = base + y;
      packed[dst++] = candidateMaterial(raw[i]) | (candidateMaterial(raw[i+1]) << 2)
        | (candidateMaterial(raw[i+2]) << 4) | (candidateMaterial(raw[i+3]) << 6);
    }
  }
  return packed;
}

export function dungeonCandidateMaterialAt(mask, x, y, z) {
  if (y < 0 || y >= candidateMaskHeight) return 2;
  const column = (x & 15) * 16 + (z & 15);
  const byte = mask[column * maskBytesPerColumn + (y >> 2)];
  return (byte >> ((y & 3) * 2)) & 3;
}

// Original Worker candidate test over a calibrated cave mask; never a guarantee of a generated spawner.
export function createDungeonPredictor(engine,input,height,{
  yieldTask=()=>new Promise(r=>setTimeout(r,0)), now=()=>performance.now(),
  cacheLimit=useSmallWorkerCache() ? 256 : 512, resultCacheLimit=65536,
}={}) {
  const profile=structuredClone(input),cache=new Map(),completed=new Map();let currentSeed;
  if(typeof profile.undergroundLakes!=='boolean'||typeof profile.undergroundLavaLakes!=='boolean'||!Number.isInteger(cacheLimit)||cacheLimit<1||cacheLimit>2048)throw new Error('刷怪笼配置无效');
  if(!Number.isInteger(resultCacheLimit)||resultCacheLimit<0||resultCacheLimit>262144)throw new Error('刷怪笼结果缓存配置无效');
  function cell(x,y,z) {
    const cx=Math.floor(x/16),cz=Math.floor(z/16),key=`${cx}:${cz}`;
    let mask=cache.get(key);
    if(!mask) {
      mask=packDungeonCandidateMask(engine.mask(cx,cz));
      cache.set(key,mask);if(cache.size>cacheLimit)cache.delete(cache.keys().next().value);
    }
    return dungeonCandidateMaterialAt(mask,x,y,z);
  }
  function possible(x,y,z,rx,rz) {
    if(y<6)return false;
    const surface=height(x,z);if(!Number.isFinite(surface))throw new Error('刷怪笼地表高度无效');
    if(y+5>=surface)return false;
    let openings=0;
    for(let px=x-rx-1;px<=x+rx+1;px++)for(let py=y-1;py<=y+roofOffset;py++)for(let pz=z-rz-1;pz<=z+rz+1;pz++) {
      if((py===y-1||py===y+roofOffset)&&cell(px,py,pz)!==0)return false;
      if((px===x-rx-1||px===x+rx+1||pz===z-rz-1||pz===z+rz+1)&&py===y&&cell(px,py,pz)===1&&cell(px,py+1,pz)===1)openings++;
    }
    return openings>=1&&openings<=5;
  }
  // A result costs one entry per checked source chunk; the masks are 8,448 bytes each.
  // Keep up to a 32 x 32 chunk scan warm when leaving, then grow normally on return.
  function releaseCaches() {
    cache.clear();
    for (const key of completed.keys()) {
      if (completed.size <= 1024) break;
      completed.delete(key);
    }
  }
  async function predict(q,structures,{signal}={}) {
    if(q.dimension!=='overworld')throw new Error('刷怪笼候选只支持主世界');
    validateBounds(q.bounds);
    const check=()=>{if(signal?.aborted)throw new Error('CANCELLED');};check();
    if(q.excludedKinds?.includes('VANILLA_SPAWNER_DUNGEON'))return [];
    const seed=parseSeed(q.seed);
    if(seed!==currentSeed){
      currentSeed=undefined;
      cache.clear();
      completed.clear();
      engine.configure(seed);
      currentSeed=seed;
    }
    const b=q.bounds,base=new JavaRandom(seed),a=base.nextLong()/2n*2n+1n,c=base.nextLong()/2n*2n+1n;
    const result=[];let deadline=now()+16;
    const minX=Math.floor((b.minX-23)/16),maxX=Math.floor((b.maxX-9)/16),minZ=Math.floor((b.minZ-23)/16),maxZ=Math.floor((b.maxZ-9)/16);
    if((maxX-minX+1)*(maxZ-minZ+1)>262144)throw new Error('刷怪笼扫描范围过大，请放大地图');
    const width=maxX-minX+1,excluded=dungeonExclusionMask(structures,minX,minZ,maxX,maxZ);
    if(excluded && !excluded.includes(0))return [];
    for(let cz=minZ;cz<=maxZ;cz++)for(let cx=minX;cx<=maxX;cx++) {
      if(!excluded?.[(cz-minZ)*width+cx-minX]) {
        const key=`${cx}:${cz}`;let candidate=null;
        if(completed.has(key)) {
          candidate=completed.get(key);completed.delete(key);completed.set(key,candidate);
        } else {
          const random=new JavaRandom(long(BigInt(cx)*a+BigInt(cz)*c)^BigInt(seed));
          if(!(profile.undergroundLakes&&random.nextInt(10)===0)&&!(profile.undergroundLavaLakes&&random.nextInt(18)===0)) {
            for(let attempt=0;attempt<8;attempt++) {
              const x=cx*16+random.nextInt(16)+8,y=random.nextInt(attemptHeightBound),z=cz*16+random.nextInt(16)+8,rx=random.nextInt(2)+2,rz=random.nextInt(2)+2;
              if(possible(x,y,z,rx,rz)) {
                candidate={kind:'VANILLA_SPAWNER_DUNGEON',subtype:String(y),x,z,certainty:'POSSIBLE',source:'Minecraft / RWG'};
                break; // Loot changes the stream after the first success, even outside this query.
              }
            }
          }
          // Cache only fully checked source chunks, independently of viewport clipping.
          // Structure exclusions are checked above on EVERY query, never cached as empty.
          check();
          if(resultCacheLimit){completed.set(key,candidate);if(completed.size>resultCacheLimit)completed.delete(completed.keys().next().value);}
        }
        if(candidate&&candidate.x>=b.minX&&candidate.x<b.maxX&&candidate.z>=b.minZ&&candidate.z<b.maxZ)result.push({...candidate});
      }
      if(now()>=deadline){await yieldTask();check();deadline=now()+16;}
    }
    check();return result;
  }
  predict.releaseCaches = releaseCaches;
  return predict;
}
