import {JavaRandom} from '../random.js';
import {biomes} from './profile.js';
import {replayMine} from './mineshaft-population.js';
import {WATER,mayConvertWater,replayLakes} from './lakes.js';

function chunkRandom({seed, cx, cz}) {
  const world = new JavaRandom(seed);
  const a = world.nextLong() / 2n * 2n + 1n;
  const b = world.nextLong() / 2n * 2n + 1n;
  return new JavaRandom(BigInt.asIntN(64, BigInt(cx) * a + BigInt(cz) * b) ^ BigInt(seed));
}

// Forge population order. Keep a successful roll unresolved unless the provider
// can replay its terrain changes and the draws before lake and dungeon generation.
export function replayPre(frame, biomeAt, isOceanAt, mountainGeode) {
  const random = chunkRandom(frame);
  const x = frame.cx * 16 + 8, z = frame.cz * 16 + 8;
  const center = biomeAt(x, z);
  if (!center) return null;
  const tags = center.tags;
  // RWG2's RailcraftWorldgenFilter denies RAILCRAFT_GEODE in raw ocean.
  // Railcraft's quarry listener continues to use the saved biome and its tags.
  if (tags.includes('WATER') && !/river/i.test(center.name) && !isOceanAt(x, z)
    && random.nextDouble() <= 0.3) return null;
  if (tags.includes('FOREST') && !tags.includes('SNOWY') && random.nextDouble() <= 0.025) return null;
  if (tags.includes('MOUNTAIN') && random.nextDouble() <= 0.3) {
    const terrain = mountainGeode?.(random, frame);
    if (!terrain) return null;
    frame.cell = terrain;
  }
  if (tags.includes('FOREST') && tags.includes('SNOWY') && random.nextDouble() <= 0.03) return null;

  const oil = biomeAt(x + random.nextInt(16), z + random.nextInt(16));
  if (!oil) return null;
  if (oil.excludedOil) return random;
  // This pack's stock oil rate is zero. Exact zero draws still enter generation.
  if (random.nextDouble() === 0 || random.nextDouble() === 0) return null;
  if (oil.surfaceOil && random.nextDouble() === 0) return null;
  return random;
}

// Share terrain within a point or area query. Only a completed source's result
// outlives the query, so seed changes and cancellations cannot retain its terrain.
export function createDungeonPopulation(engine, seed, mineAt, readChunk=(cx,cz)=>
  engine.dungeonPointChunk ? engine.dungeonPointChunk(cx,cz) : engine.mask(cx,cz)) {
  const chunks = new Map(), biomeChunks = new Map();
  function remember(cache,key,value) {
    if (cache.size>=96) cache.delete(cache.keys().next().value);
    cache.set(key,value);
    return value;
  }
  function cell(x,y,z) {
    if (y<0 || y>255) return 2;
    const cx=x>>4, cz=z>>4, key=cx+','+cz;
    let chunk=chunks.get(key);
    if (!chunk) chunk=remember(chunks,key,readChunk(cx,cz));
    if (chunk.sample) {
      const value=chunk.sample(x,y,z);
      if (value!==undefined) return value;
      chunk=chunk.complete();
      chunks.set(key,chunk);
    }
    return chunk[((x&15)*16+(z&15))*256+y];
  }
  function biomeAt(x,z) {
    const cx=x>>4, cz=z>>4, key=cx+','+cz;
    const chunk=biomeChunks.get(key) ?? remember(biomeChunks,key,engine.finalChunk(cx,cz));
    return biomes.get(chunk[(z&15)*16+(x&15)]);
  }
  return function population(cx,cz,replay=replayLakes,onPlaced) {
    const frame={seed,cx,cz,cell};
    const random=replayPre(frame,biomeAt,engine.dungeonRawOcean,engine.dungeonMountainGeode);
    if (!random) return null;
    const terrain=replayMine(mineAt?.(cx,cz),random,frame.cell,cx,cz);
    if (!terrain) return null;
    const fluidAt=engine.dungeonLakeFluid ?? ((x,z)=>mayConvertWater(engine,cx*16+8,cz*16+8,x,z) ? null : WATER);
    return replay(random,terrain,frame,fluidAt,onPlaced);
  };
}
