import {verifyDungeon} from './verify.js';
import {legacyPool} from './profile.js';
import {WATER, LAVA} from './lakes.js';

// Materials used by the calibrated Alpha base terrain and its surface replacements.
// The lake generator also compares the block identity of the two stationary fluids.
const rock = new Set([
  'minecraft:stone','minecraft:bedrock','minecraft:dirt','minecraft:grass','minecraft:gravel',
  'minecraft:sand','minecraft:sandstone','minecraft:hardened_clay','minecraft:stained_hardened_clay',
  'minecraft:cobblestone','minecraft:mossy_cobblestone','minecraft:ice','minecraft:packed_ice',
  'minecraft:snow','minecraft:clay','minecraft:mycelium','minecraft:obsidian',
  // BlockLongGrass is a terrain block with Material.grass in this version.
  'BiomesOPlenty:hardDirt','BiomesOPlenty:hardSand','BiomesOPlenty:longGrass',
]);
function material(name) {
  if (rock.has(name)) return 0;
  switch (name) {
    case 'minecraft:air': return 1;
    case 'minecraft:water': return WATER;
    case 'minecraft:lava': return LAVA;
    case 'minecraft:flowing_water': case 'minecraft:flowing_lava': return 6;
    case 'minecraft:snow_layer': return 5;
    default: return 2;
  }
}

// NH_GeodePopulator anchors the sphere at local (8,8). Railcraft scans offsets
// -8..7, so one complete Alpha chunk provides all of the original block IDs.
function mountainGeode(random, {cx,cz,cell}, terrain, names, palette) {
  if (typeof terrain.structureBlocks !== 'function') return null;
  const y0 = 16 + random.nextInt(16);
  const blocks = terrain.structureBlocks(cx,cz);
  for (let dx=-8; dx<8; dx++) {
    for (let dy=-8; dy<8; dy++) {
      for (let dz=-8; dz<8; dz++) {
        const distanceSq = dx*dx + dy*dy + dz*dz;
        if (distanceSq > 64) continue;
        const name = names[blocks[((dx+8)*16+dz+8)*256 + y0+dy]];
        if (name === 'minecraft:air') continue;
        if (name !== 'minecraft:stone') return null;
        // WorldGenGeode.placeOre draws only for successfully replaced shell blocks.
        if (distanceSq > 16 && distanceSq <= 25) random.nextDouble();
      }
    }
  }
  // The mineral shell remains solid. Only the hollow core changes the material.
  const x0 = cx*16+8, z0 = cz*16+8;
  return (x,y,z) => {
    if ((x>>4) !== cx || (z>>4) !== cz || y<0 || y>255) return cell(x,y,z);
    const dx = x-x0, dy = y-y0, dz = z-z0;
    if (dx*dx + dy*dy + dz*dz <= 16) return 1;
    return palette[blocks[((x&15)*16+(z&15))*256+y]];
  };
}

export function verifyAlphaDungeon(engine, terrain, profile, q) {
  const palette = Uint8Array.from(profile.blocks, material);
  const sampler = {
    finalChunk:engine.finalChunk, rawHeight:engine.rawHeight,
    dungeonRawOcean:()=>false, // Alpha has no RWG2 Railcraft geode veto.
    dungeonMountainGeode:(random,frame)=>mountainGeode(random,frame,terrain,profile.blocks,palette),
    dungeonLakeFluid:()=>WATER,
    mask:(cx,cz)=>Uint8Array.from(terrain.structureBlocks(cx,cz),id=>palette[id]),
  };
  if (terrain.dungeonPointChunk && profile.generateCaves) {
    sampler.dungeonPointChunk = (cx,cz)=>terrain.dungeonPointChunk(cx,cz,palette);
  }
  return verifyDungeon(sampler, q, {loot:legacyPool, source:'Minecraft / RWG', replayMines:false});
}
