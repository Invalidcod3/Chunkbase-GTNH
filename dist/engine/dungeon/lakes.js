import {lavaChunks} from './lava-regions.js';

// The base mask distinguishes rock, air and other materials. Overlays
// additionally identify the fluids placed by an earlier lake in this source.
const AIR = 1, OTHER = 2;
export const WATER = 3, LAVA = 4;
// Native terrain can distinguish non-solid blocks, other liquids and the separate isAirBlock predicate.
const NONSOLID = 5, OTHER_LIQUID = 6, MARKED_AIR = 8;
const SIDE = 16, HEIGHT = 8, WATER_LINE = 4;
const index = (x, y, z) => (x * SIDE + z) * HEIGHT + y;

// Both RWG2 and BOP draw the mask origin at 0..15 within the source. Only offsets
// 1..14 can carve. Invert that envelope for each point and group shared work.
export function waterLakeSources(positions, {minY = 0, maxY = 255} = {}) {
  const sources = new Map();
  for (const [point, [x, y, z]] of positions.entries()) {
    if (![x, z].every(n => Number.isInteger(n) && Math.abs(n) < 30000000)) throw Error('Point outside the overworld');
    if (y < minY || y > maxY) continue;
    for (let cx = Math.floor((x - 14) / SIDE); cx <= Math.floor((x - 1) / SIDE); cx++) {
      for (let cz = Math.floor((z - 14) / SIDE); cz <= Math.floor((z - 1) / SIDE); cz++) {
        const key = `${cx},${cz}`;
        if (!sources.has(key)) sources.set(key, {cx, cz, points: []});
        sources.get(key).points.push(point);
      }
    }
  }
  return [...sources.values()];
}

// A raw RWG2 lava-cave center can convert water to lava within 320 blocks.
// The conservative center search returns chunks and rounds center positions.
export function mayConvertWater(engine, sourceX, sourceZ, x, z) {
  const radius = 322;
  const nearby = lavaChunks(engine.dungeonContinent(), {
    minX: sourceX - radius, minZ: sourceZ - radius,
    maxX: sourceX + 16 + radius, maxZ: sourceZ + 16 + radius,
  });
  if (!nearby) return true;
  return nearby.some(([cx, cz]) => {
    const dx = Math.max(cx * 16 - x, 0, x - (cx * 16 + 15));
    const dz = Math.max(cz * 16 - z, 0, z - (cz * 16 + 15));
    return dx * dx + dz * dz <= radius * radius;
  });
}

function lakeVolume(random) {
  const fill = new Uint8Array(SIDE * SIDE * HEIGHT);
  const lobes = 4 + random.nextInt(4);
  for (let i = 0; i < lobes; i++) {
    const width = random.nextDouble() * 6 + 3;
    const height = random.nextDouble() * 4 + 2;
    const depth = random.nextDouble() * 6 + 3;
    const centerX = random.nextDouble() * (SIDE - width - 2) + 1 + width / 2;
    const centerY = random.nextDouble() * (HEIGHT - height - 4) + 2 + height / 2;
    const centerZ = random.nextDouble() * (SIDE - depth - 2) + 1 + depth / 2;
    for (let x = Math.max(1, Math.ceil(centerX - width / 2)); x <= Math.min(14, Math.floor(centerX + width / 2)); x++) {
      for (let z = Math.max(1, Math.ceil(centerZ - depth / 2)); z <= Math.min(14, Math.floor(centerZ + depth / 2)); z++) {
        for (let y = Math.max(1, Math.ceil(centerY - height / 2)); y <= Math.min(6, Math.floor(centerY + height / 2)); y++) {
          const dx = (x - centerX) / (width / 2), dy = (y - centerY) / (height / 2);
          const dz = (z - centerZ) / (depth / 2);
          if (dx * dx + dy * dy + dz * dz < 1) fill[index(x, y, z)] = 1;
        }
      }
    }
  }
  return fill;
}

function bordersLake(fill, i, x, y, z) {
  return (x > 0 && fill[i - SIDE * HEIGHT]) || (x < SIDE - 1 && fill[i + SIDE * HEIGHT])
    || (z > 0 && fill[i - HEIGHT]) || (z < SIDE - 1 && fill[i + HEIGHT])
    || (y > 0 && fill[i - 1]) || (y < HEIGHT - 1 && fill[i + 1]);
}

// A rejection leaves the input terrain intact. A successful lake wraps it
// with an overlay. Null means acceptance or fluid identity was ambiguous.
function placeLake(random, cell, x, y, z, fluid, onPlaced) {
  const x0 = x - 8, z0 = z - 8;
  while (y > 5) {
    const block = cell(x0, y, z0);
    if (block !== AIR && !(block & MARKED_AIR)) break;
    y--;
  }
  if (y <= 4) return cell;
  const y0 = y - 4;
  const fill = lakeVolume(random);
  let unresolved = fluid === null;
  let upperBorder = 0;
  for (let dx = 0; dx < SIDE; dx++) {
    for (let dz = 0; dz < SIDE; dz++) {
      for (let dy = 0; dy < HEIGHT; dy++) {
        const i = index(dx, dy, dz);
        if (fill[i] || !bordersLake(fill, i, dx, dy, dz)) continue;
        const material = cell(x0 + dx, y0 + dy, z0 + dz) & 7;
        const liquid = material === WATER || material === LAVA || material === OTHER_LIQUID;
        if (dy >= WATER_LINE) {
          if (liquid) return cell;
          upperBorder++;
        } else if (material === AIR || material === NONSOLID || (liquid && fluid !== null && material !== fluid)) {
          return cell;
        }
        if (material === OTHER) unresolved = true;
      }
    }
  }
  if (unresolved) return null;
  // A lava lake rolls once per upper boundary cell before testing solidity.
  // Its stone lining preserves the solid mask class.
  if (fluid === LAVA) {
    for (let i = 0; i < upperBorder; i++) random.nextInt(2);
  }
  const carved = (px, py, pz) => {
    const dx = px - x0, dy = py - y0, dz = pz - z0;
    if (dx >= 0 && dx < SIDE && dy >= 0 && dy < HEIGHT && dz >= 0 && dz < SIDE && fill[index(dx, dy, dz)]) {
      return dy < WATER_LINE ? fluid : AIR;
    }
    return null;
  };
  if (onPlaced) {
    const liquid = fluid === WATER ? 'water' : 'lava';
    onPlaced({
      origin: [x0, y0, z0], liquid,
      materialAt(px, py, pz) {
        const material = carved(px, py, pz);
        if (material === null) return null;
        return material === AIR ? 'air' : liquid;
      },
    });
  }
  return (px, py, pz) => carved(px, py, pz) ?? cell(px, py, pz);
}

const undergroundWaterHeight = 50;
// An accepted anchor is at Y 5..49. The mask starts four below it and carves at offsets 1..6.
export const undergroundWaterReach = Object.freeze({minY: 2, maxY: undergroundWaterHeight - 1 - 4 + 6});

export function replayUndergroundWater(random, cell, {cx, cz}, fluidAt, onPlaced) {
  if (!random) return null;
  if (random.nextInt(10) !== 0) return cell;
  const x = cx * 16 + 8 + random.nextInt(16), y = random.nextInt(undergroundWaterHeight), z = cz * 16 + 8 + random.nextInt(16);
  return placeLake(random, cell, x, y, z, fluidAt(x, z), onPlaced);
}

export function replayLakes(random, cell, frame, fluidAt, onPlaced) {
  let terrain = replayUndergroundWater(random, cell, frame, fluidAt, onPlaced);
  if (!terrain) return null;
  if (random.nextInt(18) === 0) {
    // This RWG2 profile draws Y at most 51, below the height-64 retry.
    const x = frame.cx * 16 + 8 + random.nextInt(16), y = random.nextInt(random.nextInt(45) + 8), z = frame.cz * 16 + 8 + random.nextInt(16);
    terrain = placeLake(random, terrain, x, y, z, LAVA, onPlaced);
    if (!terrain) return null;
  }
  return {random, cell: terrain};
}
