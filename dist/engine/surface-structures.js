import {JavaRandom,forgeRandom,regionRandom,long,parseSeed} from './random.js';
import {validateBounds} from './native.js';
import {wildNodeHeight,eldritchAltarHeight} from './structure-terrain.js';
import {markerTypeKey} from './catalog.js';

export function validateSurfaceProfile(input) {
  const p=structuredClone(input),t=p?.thaumcraft,r=p?.roguelike;
  if(p?.schemaVersion!==1||!t||!r||!p.biomes||!Number.isInteger(t.nodeRarity)||t.nodeRarity<1||!Number.isInteger(r.frequency)||r.frequency<1||r.frequency>100000)
    throw new Error('无效地表结构配置');
  for(const k of ['genAura','genStructure','genTrees','genCinnibar','genAmber','genInfusedStone'])if(typeof t[k]!=='boolean')throw new Error('缺少神秘时代生成开关');
  if(!Array.isArray(r.builtin)||!Array.isArray(r.custom)||r.builtin.length+r.custom.length>4096)throw new Error('无效 Roguelike 设置列表');
  for(const s of [...r.builtin,...r.custom,r.base])if(!s||!Number.isInteger(s.weight)||s.weight<0||typeof s.tower!=='string')throw new Error('无效 Roguelike 权重');
  for(const b of Object.values(p.biomes))if(!Array.isArray(b.tags)||typeof b.name!=='string'||!Number.isFinite(b.greatwood))throw new Error('无效结构群系目录');
  return p;
}

export function rogueTower(biome,random,r) {
  // Mirrors SpawnCriteria for dimension 0. This version checks the global blacklist;
  // its local-blacklist self-add bug does not affect validity, so no mutation is replayed.
  const valid=s=>{
    if(s.disabled||r.blacklist?.includes(0))return false;
    const whitelist=[...(r.whitelist||[]),...(s.whitelist||[])];
    return (!whitelist.length||whitelist.includes(0)) && (s.names===null&&s.tags===null||s.names?.includes(biome.name)||s.tags?.some(t=>biome.tags.includes(t)));
  };
  const select=list=>{
    const candidates=list.filter(valid),sum=candidates.reduce((n,s)=>n+s.weight,0);
    if(!sum)return null;if(sum>2147483647)throw new Error('Roguelike 总权重溢出');
    let roll=random.nextInt(sum);
    for(const s of candidates){roll-=s.weight;if(roll<0)return s.tower;}
    return null;
  };
  const builtin=select(r.builtin),custom=select(r.custom);
  return custom || (builtin&&r.novelty?builtin:valid(r.base)?r.base.tower:null);
}

function* rogueOrigins(seed,b,frequency) {
  const min=Math.max(2,Math.trunc(8*frequency/10)),max=Math.max(8,Math.trunc(32*frequency/10));
  const rx0=Math.floor(Math.floor((b.minX-103)/16)/max),rz0=Math.floor(Math.floor((b.minZ-103)/16)/max);
  const rx1=Math.floor(Math.floor((b.maxX-1+95)/16)/max),rz1=Math.floor(Math.floor((b.maxZ-1+95)/16)/max);
  if((rx1-rx0+1)*(rz1-rz0+1)>4096)throw new Error('Roguelike 查询范围过大');
  for(let rz=rz0;rz<=rz1;rz++)for(let rx=rx0;rx<=rx1;rx++) {
    const placement=regionRandom(seed,rx,rz,10387312);
    const x=(rx*max+placement.nextInt(max-min))*16+4;
    const z=(rz*max+placement.nextInt(max-min))*16+4;
    if(x+99>=b.minX && x-99<b.maxX && z+99>=b.minZ && z-99<b.maxZ)yield {x,z};
  }
}

function* rogueSites(seed,origin,biome) {
  const random=forgeRandom(seed,Math.floor(origin.x/16),Math.floor(origin.z/16));
  for(let attempt=0;attempt<50;attempt++) {
    const distance=40+random.nextInt(60),angle=random.nextDouble()*2*Math.PI;
    const x=origin.x+Math.trunc(Math.cos(angle)*distance),z=origin.z+Math.trunc(Math.sin(angle)*distance);
    const found=biome(x,z);
    if(!found.tags.some(tag=>['RIVER','BEACH','MUSHROOM','OCEAN'].includes(tag)))yield {x,z,found,random};
  }
}

function surfaceBiome(sample,p) {
  return (x,z)=>{
    const id=sample(x,z);
    if(!Object.hasOwn(p.biomes,id))throw new Error('结构包缺少群系 '+id);
    return p.biomes[id];
  };
}

export async function verifyRogueSite(q,sample,p,groundAt,{signal,yieldTask}) {
  validateBounds(q.bounds);
  const seed=parseSeed(q.seed),r=p.roguelike,biome=surfaceBiome(sample,p);
  const {minX:x,minZ:z}=q.bounds;
  let origin;
  for(const candidate of rogueOrigins(seed,q.bounds,r.frequency)) {
    const first=rogueSites(seed,candidate,biome).next().value;
    if(first?.x!==x || first.z!==z || rogueTower(first.found,first.random,r)!==q.verifyStructure.subtype)continue;
    if(origin)return null; // Two identical markers cannot identify a single source region.
    origin=candidate;
  }
  if(!origin || !r.natural)return null;
  for(const site of rogueSites(seed,origin,biome)) {
    await yieldTask();
    if(signal?.aborted)throw new Error('CANCELLED');
    const groundY=groundAt(site.x,site.z,r);
    if(groundY===null)continue;
    const subtype=rogueTower(site.found,site.random,r);
    const marker=subtype?{kind:'ROGUELIKE_DUNGEON',subtype,x:site.x,z:site.z,groundY,source:'Roguelike Dungeons',certainty:'POSSIBLE'}:null;
    return {basis:'rogueTerrain',options:[marker]};
  }
  return {basis:'rogueTerrain',options:[null]};
}

function thaumcraftCandidates(seed,biome,t) {
  function vegetation(random,cx,cz) {
    if(t.dimensionBlacklist!==-1||!t.genTrees||biome(cx*16+8,cz*16+8).blacklist!==-1)return true;
    if(random.nextInt(60)===3){const x=cx*16+random.nextInt(16),z=cz*16+random.nextInt(16);if(biome(x,z).silverwood)return false;}
    if(random.nextInt(25)===7){const x=cx*16+random.nextInt(16),z=cz*16+random.nextInt(16);if(biome(x,z).greatwood>random.nextFloat())return false;}
    const x=cx*16+random.nextInt(16),z=cz*16+random.nextInt(16);
    if(biome(x,z).hotSand&&random.nextInt(30)===0)for(let i=0;i<18;i++){
      random.nextInt(8);random.nextInt(8);
      random.nextInt(4);random.nextInt(4);
      random.nextInt(8);random.nextInt(8);
    }
    return true;
  }
  function temple(cx,cz) {
    const rx=Math.floor(cx/32),rz=Math.floor(cz/32),placement=regionRandom(seed,rx,rz,14357617);
    if(cx!==rx*32+placement.nextInt(24)||cz!==rz*32+placement.nextInt(24))return null;
    const type=biome(cx*16+8,cz*16+8).temple;if(!type)return null;
    const random=new JavaRandom(seed),a=random.nextLong(),c=random.nextLong();random.setSeed(long(BigInt(cx)*a)^long(BigInt(cz)*c)^seed);
    const orientation=random.nextInt(4),even=orientation===0||orientation===2;
    return type==='JUNGLE'?[cx*16+(even?5:7),cz*16+(even?7:5)]:type==='SWAMP'?[cx*16+(even?3:4),cz*16+(even?4:3)]:[cx*16+10,cz*16+10];
  }
  return (cx,cz)=>{
    const random=forgeRandom(seed,cx,cz);if(!vegetation(random,cx,cz))return;
    if(t.genAura&&t.dimensionBlacklist!==0&&t.dimensionBlacklist!==2) {
      const point=temple(cx,cz);
      if(point)return {kind:'THAUMCRAFT_AURA_NODE',subtype:'SCATTERED_FEATURE',x:point[0],z:point[1]};
      if(random.nextInt(t.nodeRarity)===0){const x=cx*16+random.nextInt(16),z=cz*16+random.nextInt(16);return {kind:'THAUMCRAFT_AURA_NODE',subtype:'WILD',x,z,random};}
    }
    if(t.dimensionBlacklist===-1&&t.genStructure) {
      const x=cx*16+random.nextInt(16),z=cz*16+random.nextInt(16);
      if(random.nextInt(150)!==0&&random.nextInt(66)===0)return {kind:'THAUMCRAFT_ELDRITCH_ALTAR',subtype:'',x,z};
    }
  };
}

export function thaumcraftOresEnabled(settings) {
  return settings.genCinnibar || settings.genAmber || settings.genInfusedStone;
}

export function verifyThaumcraftSite(q,sample,p,block) {
  const t=p.thaumcraft,{minX:x,minZ:z}=q.bounds,{kind,subtype}=q.verifyStructure;
  if(thaumcraftOresEnabled(t))return null;
  const candidate=thaumcraftCandidates(BigInt(q.seed),surfaceBiome(sample,p),t);
  const point=candidate(Math.floor(x/16),Math.floor(z/16));
  if(!point || point.kind!==kind || point.subtype!==subtype || point.x!==x || point.z!==z)return null;
  const marker={kind,subtype,x,z,source:'Thaumcraft',certainty:'TERRAIN_CANDIDATE'};
  if(subtype==='SCATTERED_FEATURE')return {basis:'templeNode',options:[{...marker,certainty:'POSSIBLE'}]};
  if(kind==='THAUMCRAFT_AURA_NODE') {
    const y=wildNodeHeight(block,x,z,point.random);
    return {basis:'nodeTerrain',options:[y===null?null:{...marker,y}]};
  }
  const y=eldritchAltarHeight(block,x,z);
  // An existing maze in the Outer Lands can veto an otherwise valid ring.
  // The ordering of those mazes belongs to the save, not to the seed.
  // In 12 stock saves, 118 of 143 terrain-compatible candidate positions lacked an altar.
  return y===null?{basis:'altarGround',options:[null]}:{basis:'altarMaze',options:[null,{...marker,y}]};
}

export async function surfaceStructures(q,sample,p,{signal,yieldTask=()=>new Promise(r=>setTimeout(r,0)),now=()=>performance.now(),altarSupported}={}) {
  parseSeed(q.seed);validateBounds(q.bounds);if(q.dimension!=='overworld')throw new Error('地表结构只支持主世界');
  const b=q.bounds,t=p.thaumcraft,r=p.roguelike,result=[],seed=BigInt(q.seed);
  const biome=surfaceBiome(sample,p);
  const wanted=kind=>!q.excludedKinds?.includes(kind);
  const visible=(kind,subtype,x,z)=>wanted(kind)&&wanted(markerTypeKey({kind,subtype}))&&x>=b.minX&&x<b.maxX&&z>=b.minZ&&z<b.maxZ;
  const add=(kind,subtype,x,z,source)=>{
    result.push({kind,subtype,x,z,certainty:'POSSIBLE',source});
  };
  const cancel=()=>{if(signal?.aborted)throw new Error('CANCELLED');};
  let deadline=now()+16;cancel();
  const pause=async()=>{await yieldTask();cancel();deadline=now()+16;};
  const visibleTower=[r.base,...r.builtin,...r.custom].some(s=>wanted(markerTypeKey({kind:'ROGUELIKE_DUNGEON',subtype:s.tower})));
  if(r.natural&&wanted('ROGUELIKE_DUNGEON')&&visibleTower) {
    for(const origin of rogueOrigins(seed,b,r.frequency)) {
      const site=rogueSites(seed,origin,biome).next().value;
      if(site) {
        const type=rogueTower(site.found,site.random,r);
        if(type && visible('ROGUELIKE_DUNGEON',type,site.x,site.z))add('ROGUELIKE_DUNGEON',type,site.x,site.z,'Roguelike Dungeons');
      }
      if(now()>=deadline)await pause();
    }
  }
  // The reference deliberately omits chunks whose tree/node generation would alter RNG unpredictably.
  if((wanted('THAUMCRAFT_AURA_NODE')||wanted('THAUMCRAFT_ELDRITCH_ALTAR'))&&!thaumcraftOresEnabled(t)) {
    const minX=Math.floor(b.minX/16),minZ=Math.floor(b.minZ/16),maxX=Math.floor((b.maxX-1)/16),maxZ=Math.floor((b.maxZ-1)/16);
    if((maxX-minX+1)*(maxZ-minZ+1)>262144)throw new Error('神秘时代查询区块过多');
    const candidate=thaumcraftCandidates(seed,biome,t);
    for(let cz=minZ;cz<=maxZ;cz++)for(let cx=minX;cx<=maxX;cx++){
      const point=candidate(cx,cz);
      if(point && visible(point.kind,point.subtype,point.x,point.z) &&
          (point.kind!=='THAUMCRAFT_ELDRITCH_ALTAR' || !altarSupported || await altarSupported(point.x,point.z,signal)))
        add(point.kind,point.subtype,point.x,point.z,'Thaumcraft');
      if(now()>=deadline)await pause();
    }
  }
  cancel();return result;
}
