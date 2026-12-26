function advanceChest(random, pool, rolls) {
  for (let roll = 0; roll < rolls; roll++) {
    let weight = random.nextInt(pool.weight);
    const entry = pool.entries.find(item => (weight -= item.weight) < 0);
    const count = entry.min + random.nextInt(entry.max - entry.min + 1);
    const stacks = count > entry.limit ? count : 1;
    for (let i = 0; i < stacks; i++) {
      random.nextInt(27);
    }
  }
}

// Approximate only the advancement of the enchanted-book hook. Weighted
// enchantment selection can reject a draw or exhaust compatible enchantments.
// The book's NBT is irrelevant when looking for a different target item.
function advanceBook(random) {
  random.nextInt(1);
  random.nextInt(1);
  const f = Math.fround(Math.fround(Math.fround(random.nextFloat() + random.nextFloat()) - 1) * Math.fround(0.15));
  const level = Math.trunc(Math.fround(Math.fround(31 * Math.fround(1 + f)) + 0.5));
  random.next(31);
  for (let remaining = level; random.nextInt(50) <= remaining; remaining >>= 1) random.next(31);
}

export function rollRoomChests(random, cell, [x, y, z], rx, rz, pool, rolls = 8) {
  const left = x - rx - 1, right = x + rx + 1, front = z - rz - 1, back = z + rz + 1;
  for (let px = left; px <= right; px++) {
    for (let pz = front; pz <= back; pz++) {
      if (cell(px, y - 2, pz) === 0) random.nextInt(4);
    }
  }
  const chests = [];
  const solid = (px, pz) => {
    if (chests.some(chest => chest[0] === px && chest[2] === pz)) return true;
    return (px === left || px === right || pz === front || pz === back) && cell(px, y, pz) === 0;
  };
  for (let chest = 0; chest < 2; chest++) {
    for (let trial = 0; trial < 3; trial++) {
      const px = x + random.nextInt(2 * rx + 1) - rx;
      const pz = z + random.nextInt(2 * rz + 1) - rz;
      if (solid(px, pz)) continue;
      const sides = Number(solid(px - 1, pz)) + Number(solid(px + 1, pz))
        + Number(solid(px, pz - 1)) + Number(solid(px, pz + 1));
      if (sides !== 1) continue;
      advanceBook(random);
      advanceChest(random, pool, rolls);
      chests.push([px, y, pz]);
      break;
    }
  }
  return chests;
}
