import {long,parseSeed,regionRandom} from './random.js';
import {validateBounds} from './native.js';
import {markerTypeKey} from './catalog.js';

// Rwg2StructurePredictor: fixed-height landmarks plus VillageNames monuments.
const unsigned=value=>BigInt.asUintN(64,value);
function mix(value) {
  value=unsigned(value);value=unsigned((value^(value>>30n))*0xBF58476D1CE4E5B9n);
  value=unsigned((value^(value>>27n))*0x94D049BB133111EBn);
  return value^(value>>31n);
}
const position=(x,z)=>long((BigInt(x)<<32n)^BigInt(z>>>0));
export function monumentCandidate(seed,rx,rz) {
  const random=regionRandom(seed,rx,rz,10387313);
  return [(rx*32+Math.floor((random.nextInt(27)+random.nextInt(27))/2))*16+8,
    (rz*32+Math.floor((random.nextInt(27)+random.nextInt(27))/2))*16+8];
}
export function createRwg2Structures(engine,profile,biomeNames) {
  for(const field of ['decorations','loot','twilight','monuments'])if(typeof profile?.[field]!=='boolean')throw new Error('Invalid RWG2 landmark profile');
  const chunks=new Map();let currentSeed;
  return async(q,biomeAt,{signal,yieldTask=()=>new Promise(r=>setTimeout(r,0)),now=()=>performance.now()}={})=>{
    validateBounds(q.bounds);const seed=parseSeed(q.seed);
    if(q.dimension!=='overworld')throw new Error('RWG2 landmarks require the overworld');
    const check=()=>{if(signal?.aborted)throw new Error('CANCELLED');};check();
    if(seed!==currentSeed){chunks.clear();currentSeed=seed;}
    const wanted=kind=>!q.excludedKinds?.includes(kind),b=q.bounds,result=[];
    const loot=profile.loot&&wanted('LOOTGAMES_DUNGEON');
    const requested=(profile.decorations&&(wanted('RWG2_NETHER_PORTAL')||loot&&wanted('RWG2_LAVA_CAVE_GAME'))?1:0)
      |(profile.decorations&&(profile.twilight&&(wanted('RWG2_TWILIGHT_PORTAL') || profile.junctionVersion===209&&wanted('RWG2_UNLIT_TWILIGHT_PORTAL'))||loot&&wanted('RWG2_RIVER_CHAMBER_GAME'))?2:0)
      |(profile.monuments&&wanted('OCEAN_MONUMENT')?4:0);
    if(!requested)return result;
    const x0=Math.floor(b.minX/16),z0=Math.floor(b.minZ/16),x1=Math.floor((b.maxX-1)/16),z1=Math.floor((b.maxZ-1)/16);
    if((x1-x0+1)*(z1-z0+1)>262144)throw new Error('RWG2 结构扫描范围过大，请放大地图');
    const water=(x,z,radius,deep)=>{
      for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
        const name=biomeNames[biomeAt(x+dx,z+dz)]?.toLowerCase();
        if(typeof name!=='string')throw new Error('Missing RWG2 monument biome');
        if(deep?!name.includes('deepocean')&&!name.includes('deep ocean'):!name.includes('ocean')&&!name.includes('river'))return false;
      }
      return true;
    };
    function scanChunk(cx,cz,parts){
      const key=`${cx}:${cz}`,cached=chunks.get(key)||{computed:0,items:[]};
      const missing=parts&~cached.computed;
      if(missing){
        const added=[];
        const add=(kind,subtype,x,z,y)=>added.push({kind,subtype,x,z,...(y===undefined?{}:{y}),source:kind==='OCEAN_MONUMENT'?'VillageNames':'RWG2',certainty:'TERRAIN_CANDIDATE'});
        if(missing&3){
          // Earlier engines can still supply the full exact result.
          const p=engine.landmarkChunkParts?engine.landmarkChunkParts(cx,cz,missing&3):engine.landmarkChunk(cx,cz);
          if(p?.length!==6)throw new Error('Incomplete RWG2 landmark replay');
          if((missing&1)&&p[0]){
            const choice=mix(BigInt(seed)^position(p[1],p[2])^0xD1B54A32D192ED03n);
            if((choice&3n)===0n)add('RWG2_NETHER_PORTAL','RWG2_LAVA_CAVE',p[1],p[2],39);
            else if(profile.loot)add('LOOTGAMES_DUNGEON','RWG2_LAVA_CAVE',p[1],p[2],39);
          }
          if((missing&2)&&p[3]&&profile.junctionVersion===209){
            // 2.0.9 selects the centerpiece after checking the terrain and rival centers.
            if(p[3]===2 && profile.twilight)add('RWG2_TWILIGHT_PORTAL','RWG2_RIVER_CHAMBER',p[4],p[5],64);
            else if(p[3]===3 && profile.twilight)add('RWG2_UNLIT_TWILIGHT_PORTAL','RWG2_RIVER_CHAMBER_UNLIT',p[4],p[5],64);
            else if(profile.loot)add('LOOTGAMES_DUNGEON','RWG2_RIVER_CHAMBER',p[4],p[5],66);
          }else if((missing&2)&&p[3]&&(profile.loot||profile.twilight)){
            const choice=mix(BigInt(seed)^position(p[4],p[5])^0x94D049BB133111EBn);
            if((choice&1n)===0n){
              if((choice>>1n&3n)===0n&&profile.twilight)add('RWG2_TWILIGHT_PORTAL','RWG2_RIVER_CHAMBER',p[4],p[5],64);
              else if(profile.loot)add('LOOTGAMES_DUNGEON','RWG2_RIVER_CHAMBER',p[4],p[5],66);
            }
          }
        }
        if(missing&4){
          const x=cx*16+8,z=cz*16+8;
          if(water(x,z,4,true)&&water(x,z,7,false))add('OCEAN_MONUMENT','VILLAGENAMES',x,z);
        }
        cached.items.push(...added);cached.computed|=missing;
        // Preserve the original per-chunk order after independently filling groups.
        cached.items.sort((a,b)=>rank(a)-rank(b));
        chunks.set(key,cached);if(chunks.size>4096)chunks.delete(chunks.keys().next().value);
      }
      for(const m of cached.items)if(wanted(m.kind)&&wanted(markerTypeKey(m))&&m.x>=b.minX&&m.x<b.maxX&&m.z>=b.minZ&&m.z<b.maxZ)result.push({...m});
    }
    let deadline=now()+16;
    const pause=async()=>{await yieldTask();check();deadline=now()+16;};
    const landmarks=requested&3,width=x1-x0+1,monumentChunks=new Set();
    if(requested&4){
      for(let rz=Math.floor(z0/32);rz<=Math.floor(z1/32);rz++)for(let rx=Math.floor(x0/32);rx<=Math.floor(x1/32);rx++){
        const [x,z]=monumentCandidate(seed,rx,rz);
        if(x>=b.minX&&x<b.maxX&&z>=b.minZ&&z<b.maxZ){
          const cx=Math.floor(x/16),cz=Math.floor(z/16);
          if(landmarks)monumentChunks.add((cz-z0)*width+cx-x0);
          else scanChunk(cx,cz,4);
        }
        if(now()>=deadline)await pause();
      }
    }
    if(landmarks){
      for(let cz=z0;cz<=z1;cz++)for(let cx=x0;cx<=x1;cx++){
        const monument=monumentChunks.has((cz-z0)*width+cx-x0);
        scanChunk(cx,cz,landmarks|(monument?4:0));
        if(now()>=deadline)await pause();
      }
    }else{
      // Different regions in the same row can choose different chunk rows.
      result.sort((a,b)=>a.z-b.z||a.x-b.x);
    }
    check();return result;
  };
}
const rank=m=>m.subtype==='RWG2_LAVA_CAVE'?0:m.subtype==='RWG2_RIVER_CHAMBER'?1:2;
