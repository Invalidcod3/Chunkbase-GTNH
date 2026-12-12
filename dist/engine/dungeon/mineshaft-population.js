// Corridor and crossing population follows the seed tool's dungeon-population.mjs.
// Each population source owns a disjoint 16 x 16 window beginning at chunk * 16 + 8.
const blockIndex = (x, y, z) => ((x & 15) * 16 + (z & 15)) * 256 + y;

function pieceBounds(path) {
  if (path.stairs) return [path.x, path.z, path.x+(path.alongX?8:2), path.z+(path.alongX?2:8), path.y+7];
  if (path.topY !== undefined) return [path.x, path.z, path.x + 4, path.z + 4, path.topY];
  const length = path.sections * 5;
  const left = path.alongX ? path.x : path.x - 1, north = path.alongX ? path.z - 1 : path.z;
  return [left, north, left + (path.alongX ? length : 3) - 1, north + (path.alongX ? 3 : length) - 1, path.y + 2];
}

function writePiece(random, path, cx, cz, blocks, cell) {
  const minX = cx * 16 + 8, minZ = cz * 16 + 8;
  const [left, north, right, south, top] = pieceBounds(path);
  const x0 = Math.max(minX, left - 1), z0 = Math.max(minZ, north - 1);
  const x1 = Math.min(minX + 15, right + 1), z1 = Math.min(minZ + 15, south + 1);
  const read = (x, y, z) => blocks.get(blockIndex(x, y, z)) ?? cell(x, y, z);
  // Native checks the six faces of the expanded box clipped to this source. The
  // base sampler groups liquids with other materials. Only publish known dry runs.
  for (let x = x0; x <= x1; x++) {
    for (let z = z0; z <= z1; z++) {
      for (let y = path.y - 1; y <= top + 1; y++) {
        if (x !== x0 && x !== x1 && z !== z0 && z !== z1 && y !== path.y - 1 && y !== top + 1) continue;
        const material = read(x, y, z);
        if (material !== 0 && material !== 1 && material !== 5) return false;
      }
    }
  }
  if (path.stairs) {
    // Vanilla Stairs: two level landings and five descending slices between them.
    for (let x=Math.max(left,minX); x<=Math.min(right,minX+15); x++) {
      for (let z=Math.max(north,minZ); z<=Math.min(south,minZ+15); z++) {
        const pos = path.alongX ? x-left : z-north;
        const along = path.reversed ? 8-pos : pos;
        const bottom = along<2 ? 5 : along>=7 ? 0 : Math.max(1,6-along);
        const ceiling = along<2 ? 7 : along>=7 ? 2 : 9-along;
        for (let dy=bottom; dy<=ceiling; dy++) blocks.set(blockIndex(x,path.y+dy,z),1);
      }
    }
    return true;
  }
  if (path.topY !== undefined) {
    // Each story carves two intersecting three-wide passages. The middle
    // level of a tall crossing opens only the central three-by-three shaft.
    for (let x = Math.max(left, minX); x <= Math.min(right, minX + 15); x++) {
      for (let z = Math.max(north, minZ); z <= Math.min(south, minZ + 15); z++) {
        const innerX = x > left && x < right, innerZ = z > north && z < south;
        const pillar = Math.abs(x - left - 2) === 1 && Math.abs(z - north - 2) === 1;
        for (let y = path.y; y <= top; y++) {
          const passage = y === path.y + 3 ? innerX && innerZ : innerX || innerZ;
          if (passage) blocks.set(blockIndex(x, y, z), pillar ? 0 : 1);
        }
        if (read(x, path.y - 1, z) === 1) blocks.set(blockIndex(x, path.y - 1, z), 0);
      }
    }
    return true;
  }
  return writeCorridor(random, path, minX, minZ, left, north, blocks, read);
}

function writeCorridor(random, path, minX, minZ, left, north, blocks, read) {
  const length = 5 * path.sections;
  function put(across, dy, along, material, onlyOverAir = false) {
    const distance = path.reversed ? length - 1 - along : along;
    const x = left + (path.alongX ? distance : across);
    const z = north + (path.alongX ? across : distance);
    if (x < minX || x >= minX + 16 || z < minZ || z >= minZ + 16) return;
    const y = path.y + dy;
    if (!onlyOverAir || read(x, y, z) === 1) blocks.set(blockIndex(x, y, z), material);
  }
  // The roof draws run across the full piece even when a cell falls outside the source.
  for (let across = 0; across < 3; across++) {
    for (let along = 0; along < length; along++) {
      put(across, 0, along, 1);
      put(across, 1, along, 1);
      if (random.nextFloat() <= Math.fround(0.8)) put(across, 2, along, 1);
    }
  }
  for (let support = 2; support < length; support += 5) {
    for (const side of [0, 2]) {
      put(side, 0, support, 0);
      put(side, 1, support, 0);
      put(side, 2, support, 0);
    }
    if (random.nextInt(4) !== 0) put(1, 2, support, 0);
    // Cobweb material is solid for the dungeon predicate. Torches and rails are non-solid, non-air.
    for (const delta of [-1, 1, -2, 2]) {
      for (const side of [0, 2]) {
        if (random.nextFloat() < Math.fround(Math.abs(delta) === 1 ? 0.1 : 0.05)) put(side, 2, support + delta, 0);
      }
    }
    for (const delta of [-1, 1]) {
      if (random.nextFloat() < Math.fround(0.05)) put(1, 2, support + delta, 5);
    }
    if (random.nextInt(100) === 0 || random.nextInt(100) === 0) return false;
  }
  for (let across = 0; across < 3; across++) {
    for (let along = 0; along < length; along++) put(across, -1, along, 0, true);
  }
  if (path.rails) {
    for (let along = 0; along < length; along++) {
      const distance = path.reversed ? length - 1 - along : along;
      const x = path.x + (path.alongX ? distance : 0), z = path.z + (path.alongX ? 0 : distance);
      if (x < minX || x >= minX + 16 || z < minZ || z >= minZ + 16) continue;
      if (read(x, path.y - 1, z) !== 0) return false; // Cannot establish a normal supporting cube.
      if (random.nextFloat() < Math.fround(0.7)) put(1, 0, along, 5);
    }
  }
  return true;
}

// Only the clicked source (or the source of a checked lake) is known to have
// populated before its own dungeon. Do not apply a neighbour's speculative writes.
export function replayMine(entry, random, cell, cx, cz) {
  if (entry === undefined) return cell;
  if (!entry) return null;
  const blocks = new Map();
  for (const path of entry.paths) {
    if (path.spiders || !writePiece(random,path,cx,cz,blocks,cell)) return null;
  }
  const left = cx*16+8, north = cz*16+8;
  return (x,y,z) => x>=left && x<left+16 && z>=north && z<north+16 && y>=0 && y<256
    ? blocks.get(blockIndex(x,y,z)) ?? cell(x,y,z) : cell(x,y,z);
}
