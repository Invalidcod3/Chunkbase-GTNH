import {validateBounds} from '../native.js';
import {dungeonSourceBounds} from '../query-regions.js';
import {parseSeed} from '../random.js';
import {createDungeonPopulation} from './population.js';
import {mineshaftsForArea} from './mineshaft-layout.js';
import {firstDungeonRoom} from './room.js';

// The Worker configures its shared engine before a scan. Older external packs
// can supply a dedicated engine with its own seed selection.
export function createDungeonRoomScan(engine,{yieldTask,now,configure}) {
  const completed=new Map();
  // Area scans revisit whole chunks. Keep the 64 KiB material masks instead of
  // retaining a point sampler's base blocks and metadata for every open chunk.
  const readChunk=engine.mask?.bind(engine);
  let currentSeed, minesEnabled, currentFastRandom;
  function trim(limit) {
    while (completed.size>limit) completed.delete(completed.keys().next().value);
  }
  async function scan(q,{signal}={}) {
    const check=()=>{ if (signal?.aborted) throw Error('CANCELLED'); };
    check();
    if (q.dimension!=='overworld') throw Error('刷怪笼候选只支持主世界');
    const b=q.bounds;
    validateBounds(b);
    const {minX,maxX,minZ,maxZ}=dungeonSourceBounds(b);
    if ((maxX-minX+1)*(maxZ-minZ+1)>262144) throw Error('刷怪笼扫描范围过大，请放大地图');
    const seed=parseSeed(q.seed), mines=q.config?.mineshaftsEnabled!==false;
    const fastRandom=q.config?.mineshaftFastRandom ?? true;
    if (seed!==currentSeed || mines!==minesEnabled || fastRandom!==currentFastRandom) {
      completed.clear();
      if (seed!==currentSeed) configure?.(seed);
      currentSeed=seed;
      minesEnabled=mines;
      currentFastRandom=fastRandom;
    }
    // A different worker may have finished a neighbouring batch. Reuse its
    // visible outcome only for this request, without overwriting local state
    // (which distinguishes an unresolved source from eight failed attempts).
    const prior=q.structureGroup==='dungeons' ? q.dungeonReuse : undefined;
    // Build small layout tiles on demand. A warm pan needs only the new sources.
    const layouts=new Map();
    function mineAt(cx,cz) {
      const x=Math.floor(cx/8)*8, z=Math.floor(cz/8)*8, key=x+','+z;
      let layout=layouts.get(key);
      if (!layout) {
        layout=mineshaftsForArea(seed,x,z,x+7,z+7,fastRandom);
        if (layouts.size>=8) layouts.delete(layouts.keys().next().value);
        layouts.set(key,layout);
      }
      return layout.get(cx+','+cz);
    }
    const population=createDungeonPopulation(engine,seed,mines ? mineAt : undefined,readChunk);
    const result=[];
    let deadline=now()+16;
    for (let cz=minZ;cz<=maxZ;cz++) for (let cx=minX;cx<=maxX;cx++) {
      const key=cx+','+cz;
      let center;
      if (completed.has(key)) {
        center=completed.get(key);
        completed.delete(key);
        completed.set(key,center);
      } else {
        const known=prior?.find(({area})=>cx>=area.minX && cx<=area.maxX && cz>=area.minZ && cz<=area.maxZ);
        if(known){
          center=known.centres.find(([x,,z])=>Math.floor((x-8)/16)===cx && Math.floor((z-8)/16)===cz);
        }else{
          const attempt=population(cx,cz);
          if (attempt) center=firstDungeonRoom(attempt.random,attempt.cell,engine.rawHeight,cx,cz)?.center ?? null;
          check();
          completed.set(key,center);
          trim(65536);
        }
      }
      if (center) {
        const [x,y,z]=center;
        if (x>=b.minX && x<b.maxX && z>=b.minZ && z<b.maxZ)
          result.push({kind:'VANILLA_SPAWNER_DUNGEON',subtype:String(y),x,y,z,certainty:'POSSIBLE',source:'Minecraft / RWG2'});
      }
      if (now()>=deadline) { await yieldTask(); check(); deadline=now()+16; }
    }
    check();
    return result;
  }
  scan.releaseCaches=()=>trim(1024);
  return scan;
}
