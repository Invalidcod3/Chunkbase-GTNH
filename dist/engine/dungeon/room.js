function possibleDungeonRoom(cell, height, x, y, z, rx, rz) {
  if (y < 6 || cell(x, y - 1, z) !== 0 || cell(x, y + 4, z) !== 0) return false;
  const left = x - rx - 1, right = x + rx + 1;
  const top = z - rz - 1, bottom = z + rz + 1;
  const doorway = (px, pz) => cell(px, y, pz) === 1 && cell(px, y + 1, pz) === 1;
  let openings = 0;
  for (let px = left; px <= right; px++) {
    openings += doorway(px, top) + doorway(px, bottom);
    if (openings > 5) return false;
  }
  for (let pz = top + 1; pz < bottom; pz++) {
    openings += doorway(left, pz) + doorway(right, pz);
    if (openings > 5) return false;
  }
  if (openings === 0) return false;
  for (let px = left; px <= right; px++) {
    for (let pz = top; pz <= bottom; pz++) {
      if (cell(px, y - 1, pz) !== 0 || cell(px, y + 4, pz) !== 0) return false;
    }
  }
  const surface = height(x, z);
  if (!Number.isFinite(surface)) throw Error('刷怪笼地表高度无效');
  return y + 5 < surface;
}

// Later rooms depend on all writes and RNG consumption of the first successful room.
export function firstDungeonRoom(random, terrain, height, cx, cz) {
  for (let attempt = 1; attempt <= 8; attempt++) {
    const x = cx * 16 + 8 + random.nextInt(16), y = random.nextInt(128), z = cz * 16 + 8 + random.nextInt(16);
    const rx = 2 + random.nextInt(2), rz = 2 + random.nextInt(2);
    if (possibleDungeonRoom(terrain, height, x, y, z, rx, rz)) return {center: [x, y, z], rx, rz};
  }
  return null;
}
