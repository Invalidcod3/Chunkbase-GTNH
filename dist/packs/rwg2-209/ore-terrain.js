import {parseSeed} from '../../engine/random.js';

// Factories loaded from the same URL can share the isolated TeaVM module.
const replaySeeds = new WeakMap();

export function createOreTerrain(engine, engineURL) {
  let lastSeed, heights;
  const replayURL = new URL(engineURL);
  replayURL.searchParams.set('ore-verification', '1');
  let replayAttempt = 0;
  return {
    oreTerrainSampler(q) {
      if (typeof engine.oreTerrainHeight !== 'function') return null;
      const seed = parseSeed(q.seed);
      if (seed !== lastSeed) {
        lastSeed = seed;
        heights = new Map();
      }
      const samples = heights;
      // Estimate the same upper bound used in calibration: the highest of four
      // unblended samples on the 128-block grid plus the hillside allowance.
      return (x,z) => {
        const left = Math.floor(x/128)*128, top = Math.floor(z/128)*128;
        let highest = 0;
        for (const px of [left,left+128]) for (const pz of [top,top+128]) {
          const key = px+','+pz;
          if (!samples.has(key)) {
            const height = engine.oreTerrainHeight(seed,px,pz);
            if (samples.size >= 4096) samples.delete(samples.keys().next().value);
            samples.set(key,height);
          }
          highest = Math.max(highest,samples.get(key));
        }
        return highest+24;
      };
    },
    async oreHostProbe(q) {
      if (typeof engine.mask !== 'function') return null;
      const seed = parseSeed(q.seed);
      let replay;
      try {
        replay = await import(replayURL.href);
      } catch (error) {
        // A failed ESM download is cached by URL. Allow the next point check to retry.
        replayURL.searchParams.set('ore-retry', String(++replayAttempt));
        throw error;
      }
      if (typeof replay.configure !== 'function' || typeof replay.mask !== 'function') return null;
      const chunks = new Map();
      return {rocks(x,z,lo,hi) {
        const cx = Math.floor(x/16), cz = Math.floor(z/16), key = cx+','+cz;
        if (!chunks.has(key)) {
          if (replaySeeds.get(replay) !== seed) {
            replay.configure(seed);
            replaySeeds.set(replay,seed);
          }
          chunks.set(key,Uint8Array.from(replay.mask(cx,cz)));
        }
        const blocks = chunks.get(key), column = ((x&15)*16+(z&15))*256;
        let count = 0;
        for (let y=Math.max(0,lo); y<=Math.min(hi,255); y++)
          if (blocks[column+y]===0) count++;
        return count;
      }};
    },
  };
}
