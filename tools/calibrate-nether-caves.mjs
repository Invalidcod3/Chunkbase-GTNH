import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createNetherOreTerrain } from '../dist/engine/nether-ore-terrain.js';
import { createCaveColumns } from '../dist/engine/nether-ore-caves.js';

// Pass the native per-stage files captured with the GTNH 2.9.2 Nether provider.
const files = process.argv.slice(2);
if (!files.length) throw Error('Usage: node tools/calibrate-nether-caves.mjs native-<seed>.json [...]');
for (const file of files) {
  const { seed, palette, rows } = JSON.parse(await readFile(file, 'utf8'));
  const rock = palette['tile.hellrock'], air = palette['tile.air'];
  assert.ok(rock && air && rows.length, 'Missing Nether reference columns');
  const terrain = createNetherOreTerrain(seed);
  let removed = 0;
  for (const [cx, cz, , surface, carved] of rows) {
    assert.equal(surface.length, 128);
    assert.equal(carved.length, 128);
    const replay = createCaveColumns(seed, terrain.solidColumn);
    const mask = replay(cx * 16 + 7, cz * 16 + 9);
    const predicted = Array.from(surface, (block, y) => block === rock && mask[y] ? air : block).join('');
    assert.equal(predicted, carved, `seed ${seed}, chunk (${cx}, ${cz})`);
    for (let y = 0; y < 128; y++) removed += surface[y] !== carved[y];
  }
  console.log(`${seed}: ${rows.length} matching columns, ${removed} carved blocks`);
}
