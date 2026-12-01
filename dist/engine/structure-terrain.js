import {meteoriteSite,predictModStructures,validateModConfig} from './mod-structures.js';

// Material equivalence for the RWG terrain palettes before population.
const air='minecraft:air';
const water=new Set(['minecraft:water','minecraft:flowing_water']);
const skippedGround=new Set([air,...water,'minecraft:snow_layer','minecraft:grass','minecraft:mycelium',
  'BiomesOPlenty:bopGrass','BiomesOPlenty:longGrass']);

export function terrainReader(engine,palette) {
  const chunks=new Map();
  return (x,y,z)=>{
    if(y<0 || y>255)return air;
    const cx=Math.floor(x/16),cz=Math.floor(z/16),key=cx+','+cz;
    let blocks=chunks.get(key);
    if(!blocks) {
      blocks=engine.structureBlocks(cx,cz);
      if(blocks?.length!==65536)throw new Error('RWG 地形区块不完整');
      if(chunks.size>=32)chunks.delete(chunks.keys().next().value);
      chunks.set(key,blocks);
    }
    const name=palette[blocks[((x&15)*16+(z&15))*256+y]];
    if(name===undefined)throw new Error('RWG 地形方块未登记');
    return name;
  };
}

// Dungeon.validLocation and WorldEditor.validGroundBlock in Roguelike 1.6.6-GTNH.
export function rogueGround(block,x,z,{lowerLimit,upperLimit}) {
  let y=upperLimit;
  if(block(x,y,z)!==air)return null;
  while(skippedGround.has(block(x,y,z))) {
    if(--y<lowerLimit || water.has(block(x,y,z)))return null;
  }
  let holes=0;
  for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++) {
    if(!skippedGround.has(block(x+dx,y+4,z+dz)))return null;
    if(skippedGround.has(block(x+dx,y-3,z+dz)) && ++holes>8)return null;
  }
  return y;
}

// Estimate local standing height around the village start. Each building later
// levels its own footprint, which may lie outside this start chunk.
export function villageSurface(block,x,z) {
  const heights=[];
  for(const dx of [-4,0,4])for(const dz of [-4,0,4]) {
    for(let y=255;y>=0;y--) {
      const name=block(x+dx,y,z+dz);
      if(name!==air && name!=='minecraft:snow_layer') {heights.push(y+1);break;}
    }
  }
  heights.sort((a,b)=>a-b);
  return heights[Math.floor(heights.length/2)];
}

// TC4 Utils.getFirstUncoveredY starts at Y=5 and can find an underground cave.
export function wildNodeHeight(block,x,z,random) {
  let y=6;
  while(y<256 && block(x,y,z)!==air)y++;
  const raised=y+random.nextInt(4),target=block(x,raised,z);
  if(target===air || cover(target) || water.has(target) || target==='minecraft:lava' || target==='minecraft:flowing_lava')y=raised;
  // createNodeAt places its tile only in air, even after the replaceability check.
  return y<256 && block(x,y,z)===air?y:null;
}

const ringGround=new Set(['minecraft:stone','minecraft:sand','minecraft:packed_ice',
  'minecraft:grass','minecraft:gravel','minecraft:dirt']);
const cover=block=>block==='minecraft:snow_layer' || block==='minecraft:tallgrass';
const ringSamples=[[0,0],[-3,-3],[3,0],[3,3],[0,3]];

function skyHeight(block,x,z) {
  // getHeightValue uses the skylight heightmap. Thin snow and grass have zero opacity.
  let base=255;
  while(base>=0 && (block(x,base,z)===air || cover(block(x,base,z))))base--;
  return base+1;
}

function ringSupport(block,x,base,z) {
  let y=base;
  while(y<=base+2 && block(x,y,z)!==air)y++;
  if(y>base+2)return null;
  const ground=block(x,y-1,z);
  return cover(ground)?block(x,y-2,z):ground;
}

export function altarSurfaceSupported(block,x,z) {
  const base=skyHeight(block,x,z)-1;
  return base>=0 && ringSamples.every(([dx,dz])=>{
    const ground=ringSupport(block,x+dx,base,z+dz);
    return ground!==air && !water.has(ground);
  });
}

export function eldritchAltarHeight(block,x,z) {
  const base=skyHeight(block,x,z)-1;
  if(base<0 || base>=255 || !ringSamples.every(([dx,dz])=>ringGround.has(ringSupport(block,x+dx,base,z+dz))))return null;
  return base+1; // TileEldritchAltar, one block below its accompanying node.
}

// SlimeIslandGen uses its own unseeded Random for altitude (0..49) and island size.
export function slimeIslandBase(block,x,z) {
  const min=skyHeight(block,x-16,z-16)+50;
  return min>255?null:[min,Math.min(255,min+49)];
}

// The puzzle master is three blocks above the room floor. The generator starts
// at 128 even in high terrain and requires the entire 21×21 plane to qualify.
export function puzzleMasterHeight(block,x,z) {
  for(let y=128;y>20;y--) {
    let solid=true;
    for(let dx=-10;solid && dx<=10;dx++)for(let dz=-10;dz<=10;dz++) {
      const name=block(x+dx,y,z+dz);
      if(skippedGround.has(name) || name==='minecraft:lava' || name==='minecraft:flowing_lava'){solid=false;break;}
    }
    if(solid)return y-7;
  }
  return null;
}

// Only entries occurring in the pre-population block palette can be read here.
const meteorHost=new Set(['minecraft:stone','minecraft:cobblestone','minecraft:grass','minecraft:sand',
  'minecraft:dirt','minecraft:gravel','minecraft:hardened_clay','minecraft:stained_hardened_clay','minecraft:ice','minecraft:snow']);

export function meteoriteHeight(block,x,z,startY) {
  // ChunkOnly reads air outside the owner's chunk. AE2 uses half-open 12/30-block cubes.
  const minX=Math.max(x-15,x&~15),maxX=Math.min(x+15,(x&~15)+16);
  const minZ=Math.max(z-15,z&~15),maxZ=Math.min(z+15,(z&~15)+16);
  for(let y=startY;y>=40;y-=15) {
    if(!meteorHost.has(block(x,y,z)))continue;
    let near=0,total=0,blocked=false;
    for(let xx=minX;!blocked && xx<maxX;xx++)for(let zz=minZ;!blocked && zz<maxZ;zz++) {
      for(let yy=y-15;yy<y+15;yy++) {
        const name=block(xx,yy,zz);
        if(name==='minecraft:water'){blocked=true;break;}
        if(!meteorHost.has(name))continue;
        total++;
        if(xx>=x-6 && xx<x+6 && zz>=z-6 && zz<z+6 && yy>=y-6 && yy<y+6)near++;
      }
    }
    if(!blocked && total>200 && near>80)return y;
  }
  return null;
}

export function verifyModTerrain(q,block) {
  const {kind}=q.verifyStructure,{minX:x,minZ:z}=q.bounds;
  if(kind==='AE2_METEORITE') {
    const config=validateModConfig(q.config?.modStructures),distance=config.meteoriteDistance;
    const site=meteoriteSite(q.seed,Math.floor(x/distance),Math.floor(z/distance),config);
    if(!config.meteoritesEnabled || site.x!==x || site.z!==z || site.subtype!==q.verifyStructure.subtype)return null;
    const y=meteoriteHeight(block,x,z,site.startY);
    const marker={kind,subtype:site.subtype,x,y,z,source:'Applied Energistics 2',certainty:'TERRAIN_CANDIDATE'};
    return {basis:'meteorTerrain',options:[y===null?null:marker]};
  }
  const marker=predictModStructures(q).find(m=>m.kind===kind && m.x===x && m.z===z);
  if(!marker)return null;
  if(kind==='LOOTGAMES_DUNGEON') {
    const y=puzzleMasterHeight(block,x,z);
    return {basis:'puzzleTerrain',options:[y===null?null:{...marker,subtype:q.verifyStructure.subtype,y}]};
  }
  const range=slimeIslandBase(block,x,z);
  const island=range && {...marker,yRange:range};
  if(range && range[1]-range[0]<49) {
    const visible=range[1]-range[0]+1;
    return {basis:'slimeTerrain',options:visible>=25?[island,null]:[null,island]};
  }
  return {basis:'slimeTerrain',options:[island]};
}
