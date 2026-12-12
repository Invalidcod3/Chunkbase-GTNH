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

export function verifyAlphaDungeon(engine, terrain, profile, q) {
  const palette = Uint8Array.from(profile.blocks, material);
  const sampler = {
    finalChunk:engine.finalChunk, rawHeight:engine.rawHeight,
    dungeonRawOcean:()=>false, // Alpha has no RWG2 Railcraft geode veto.
    dungeonLakeFluid:()=>WATER,
    mask:(cx,cz)=>Uint8Array.from(terrain.structureBlocks(cx,cz),id=>palette[id]),
  };
  if (terrain.dungeonPointChunk && profile.generateCaves) {
    sampler.dungeonPointChunk = (cx,cz)=>terrain.dungeonPointChunk(cx,cz,palette);
  }
  return verifyDungeon(sampler, q, {loot:legacyPool, source:'Minecraft / RWG', replayMines:false});
}
