import {validateBounds} from './native.js';
import {usesMineshaftFastRandom} from './overworld.js';

const blockingKinds = new Set(['STRONGHOLD', 'VILLAGE', 'MINESHAFT']);

// Keep the most recent surrounding rectangle per provider. A pan only needs its new strips.
export function createDungeonNeighbours(scan) {
  let previous;
  return async function neighbours(q, signal) {
    const b = q.bounds;
    validateBounds(b);
    const bounds = {
      minX:Math.max(-30000000, b.minX-144), maxX:Math.min(30000000, b.maxX+144),
      minZ:Math.max(-30000000, b.minZ-144), maxZ:Math.min(30000000, b.maxZ+144),
    };
    validateBounds(bounds);
    // These are the only runtime settings used by the three blocking structures.
    // Their visibility in the map is independent of their presence in the world.
    const config = {villagesEnabled:q.config?.villagesEnabled!==false, mineshaftsEnabled:q.config?.mineshaftsEnabled!==false,
      mineshaftFastRandom:usesMineshaftFastRandom(q.config)};
    const key = JSON.stringify([String(q.seed), q.dimension, config]);
    const cached = previous?.key===key ? previous : null;
    const check = () => { if (signal?.aborted) throw new Error('CANCELLED'); };
    check();
    const read = area => scan({seed:q.seed, dimension:q.dimension, config, bounds:area}, signal);
    let markers;
    if (cached && cached.bounds.minX<bounds.maxX && bounds.minX<cached.bounds.maxX &&
        cached.bounds.minZ<bounds.maxZ && bounds.minZ<cached.bounds.maxZ) {
      const minX = Math.max(cached.bounds.minX,bounds.minX), maxX = Math.min(cached.bounds.maxX,bounds.maxX);
      const minZ = Math.max(cached.bounds.minZ,bounds.minZ), maxZ = Math.min(cached.bounds.maxZ,bounds.maxZ);
      markers = cached.markers.filter(({x,z})=>x>=bounds.minX && x<bounds.maxX && z>=bounds.minZ && z<bounds.maxZ);
      if (minX===bounds.minX && maxX===bounds.maxX && minZ===bounds.minZ && maxZ===bounds.maxZ) return markers;
      for (const strip of [
        {...bounds, maxZ:minZ}, {...bounds, minZ:maxZ},
        {...bounds, minZ, maxZ, maxX:minX}, {...bounds, minZ, maxZ, minX:maxX},
      ]) {
        if (strip.minX<strip.maxX && strip.minZ<strip.maxZ) {
          markers.push(...await read(strip));
          check();
        }
      }
    } else {
      markers = await read(bounds);
      check();
    }
    previous = {key, bounds, markers};
    return markers;
  };
}

// Each structure excludes an inclusive square of 17 x 17 source chunks.
export function dungeonExclusionMask(structures, minX, minZ, maxX, maxZ) {
  const width = maxX-minX+1;
  let mask;
  for (const point of structures) {
    if (!blockingKinds.has(point.kind)) continue;
    const x = Math.floor(point.x/16), z = Math.floor(point.z/16);
    const left = Math.max(minX,x-8), right = Math.min(maxX,x+8);
    const top = Math.max(minZ,z-8), bottom = Math.min(maxZ,z+8);
    if (right<left || bottom<top) continue;
    mask ??= new Uint8Array(width*(maxZ-minZ+1));
    for (let row=top; row<=bottom; row++) {
      const start = (row-minZ)*width;
      mask.fill(1, start+left-minX, start+right-minX+1);
    }
  }
  return mask;
}
