import { JavaRandom } from './random.js';

const f32 = Math.fround;
const pi = f32(Math.PI);
const angleIndex = f32(10430.378);
const sine = Float32Array.from({ length: 65536 }, (_, i) => Math.sin(i * Math.PI * 2 / 65536));
const sin = angle => sine[Math.trunc(f32(angle * angleIndex)) & 65535];
const cos = angle => sine[Math.trunc(f32(f32(angle * angleIndex) + 16384)) & 65535];

// Hodgepodge 2.7.227 assigns the MapGenBase RNG state directly in StdLCG.setSeed.
function mapRandom(seed) {
  const random = new JavaRandom(0);
  random.state = BigInt.asUintN(48, seed);
  return random;
}

// Each Nether tunnel uses java.util.Random with the usual constructor seed scramble.
// Two 24-bit limbs keep its hot multiply-add exact in JavaScript number arithmetic.
class TunnelRandom extends JavaRandom {
  setSeed(seed) {
    const state = Number(BigInt.asUintN(48, BigInt(seed) ^ 0x5deece66dn));
    this.low = state & 0xffffff;
    this.high = Math.floor(state / 0x1000000);
  }

  next(bits) {
    const lowProduct = this.low * 0xece66d + 11;
    this.high = (this.high * 0xece66d + this.low * 0x5de + Math.floor(lowProduct / 0x1000000)) & 0xffffff;
    this.low = lowProduct & 0xffffff;
    if (bits <= 24) return this.high >>> (24 - bits);
    return this.high * 2 ** (bits - 24) + (this.low >>> (48 - bits));
  }

  nextInt(bound) {
    if (bound === 4) return this.next(2);
    return super.nextInt(bound);
  }
}

function tunnel(seed, x, y, z, width, yaw, pitch, start, end, stretch) {
  return { seed, x, y, z, width, yaw, pitch, start, end, stretch };
}

function tracePath(branch) {
  let { x, y, z, yaw, pitch, start, end } = branch;
  const { width, stretch } = branch;
  const random = new TunnelRandom(branch.seed);
  const room = start === -1;
  if (end <= 0) end = 112 - random.nextInt(28);
  if (room) start = end >> 1;
  const fork = random.nextInt(end >> 1) + (end >> 2);
  const gentle = random.nextInt(6) === 0;
  let yawDrift = 0, pitchDrift = 0;
  const steps = [];
  branch.minX = branch.minZ = Infinity;
  branch.maxX = branch.maxZ = -Infinity;
  function drift(scale) {
    return f32(f32(f32(random.nextFloat() - random.nextFloat()) * random.nextFloat()) * scale);
  }
  for (let step = start; step < end; step++) {
    const radius = 1.5 + f32(sin(f32(f32(step * pi) / end)) * width);
    x += f32(cos(yaw) * cos(pitch));
    y += sin(pitch);
    z += f32(sin(yaw) * cos(pitch));
    pitch = f32(f32(pitch * (gentle ? f32(.92) : f32(.7))) + f32(pitchDrift * f32(.1)));
    yaw = f32(yaw + f32(yawDrift * f32(.1)));
    pitchDrift = f32(f32(pitchDrift * f32(.9)) + drift(2));
    yawDrift = f32(f32(yawDrift * f32(.75)) + drift(4));
    if (!room && step === fork && width > 1) {
      branch.children = [-1, 1].map(sign => tunnel(random.nextLong(), x, y, z,
        f32(random.nextFloat() * .5 + .5), f32(yaw + sign * f32(pi / 2)), f32(pitch / 3), step, end, 1));
      break;
    }
    if (!room && random.nextInt(4) === 0) continue;
    steps.push({ x, y, z, radius, vertical: radius * stretch, remaining: end - step });
    branch.minX = Math.min(branch.minX, x - radius);
    branch.maxX = Math.max(branch.maxX, x + radius);
    branch.minZ = Math.min(branch.minZ, z - radius);
    branch.maxZ = Math.max(branch.maxZ, z + radius);
  }
  return steps;
}

function tunnelsFromChunk(seed, cx, cz) {
  const random = mapRandom(seed);
  const roots = [];
  const count = random.nextInt(random.nextInt(random.nextInt(10) + 1) + 1);
  if (random.nextInt(5) !== 0) return roots;
  for (let i = 0; i < count; i++) {
    const x = cx * 16 + random.nextInt(16);
    const y = random.nextInt(128);
    const z = cz * 16 + random.nextInt(16);
    let tunnels = 1;
    if (random.nextInt(4) === 0) {
      roots.push(tunnel(random.nextLong(), x, y, z, f32(1 + f32(random.nextFloat() * 6)), 0, 0, -1, -1, .5));
      tunnels += random.nextInt(4);
    }
    for (let j = 0; j < tunnels; j++) {
      const yaw = f32(f32(random.nextFloat() * pi) * 2);
      const pitch = f32((random.nextFloat() - .5) / 4);
      const width = f32(f32(random.nextFloat() * 2) + random.nextFloat()) * 2;
      roots.push(tunnel(random.nextLong(), x, y, z, width, yaw, pitch, 0, 0, .5));
    }
  }
  return roots;
}

// Scope the source-chunk and centreline caches to one verification. The returned
// column marks positions the carver can remove when the surface block is netherrack.
export function createCaveColumns(seed, solidColumn) {
  const worldSeed = BigInt(seed);
  const random = mapRandom(worldSeed);
  const xSalt = random.nextLong(), zSalt = random.nextLong();
  const origins = new Map();
  const lavaColumns = new Map(), masks = new Map();

  // The shell scan only asks about Y=0..31, where empty base terrain is lava.
  function isLava(x, z, y) {
    const key = x + ',' + z;
    let solid = lavaColumns.get(key);
    if (!solid) {
      solid = solidColumn(x, z);
      lavaColumns.set(key, solid);
    }
    return !solid(y);
  }

  function shellHasLava(x0, x1, z0, z1, lo, hi) {
    if (lo >= 32 || hi < lo) return false;
    for (let x = x0; x < x1; x++) {
      for (let z = z0; z < z1; z++) {
        if (x === x0 || x === x1 - 1 || z === z0 || z === z1 - 1) {
          for (let y = lo; y <= Math.min(31, hi); y++) {
            if (isLava(x, z, y)) return true;
          }
        } else if (isLava(x, z, lo) || (hi < 32 && isLava(x, z, hi))) return true;
      }
    }
    return false;
  }

  return function column(x, z) {
    const key = x + ',' + z;
    if (masks.has(key)) return masks.get(key);
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
    const left = cx * 16, top = cz * 16, centreX = left + 8, centreZ = top + 8;
    const mask = new Uint8Array(128);
    function visit(branch) {
      const limit = branch.width + 18;
      const room = branch.start === -1;
      // Each step can move at most one horizontal block.
      const reach = (room ? 58 : 113) + limit;
      if (Math.abs(branch.x - centreX) > reach || Math.abs(branch.z - centreZ) > reach) return;
      const steps = branch.path ??= tracePath(branch);
      if (!branch.children && (x + .5 < branch.minX || x + .5 > branch.maxX ||
          z + .5 < branch.minZ || z + .5 > branch.maxZ)) return;
      for (const p of steps) {
        const dx = p.x - centreX, dz = p.z - centreZ, r = p.radius;
        if (dx * dx + dz * dz - p.remaining * p.remaining > limit * limit) return;
        if (Math.abs(dx) > 16 + 2 * r || Math.abs(dz) > 16 + 2 * r) continue;
        const nx = (x + .5 - p.x) / r, nz = (z + .5 - p.z) / r;
        // Rooms stop at the first section accepted by the whole target chunk.
        if (!room && nx * nx + nz * nz >= 1) continue;
        const lo = Math.max(1, Math.floor(p.y - p.vertical) - 1);
        const hi = Math.min(120, Math.floor(p.y + p.vertical) + 1);
        if (shellHasLava(Math.max(left, Math.floor(p.x - r) - 1), Math.min(left + 16, Math.floor(p.x + r) + 1),
          Math.max(top, Math.floor(p.z - r) - 1), Math.min(top + 16, Math.floor(p.z + r) + 1), lo - 1, hi + 1)) continue;
        if (nx * nx + nz * nz < 1) {
          for (let h = lo; h < hi; h++) {
            const ny = (h + .5 - p.y) / p.vertical;
            // The 1.7.10 block-array index starts one cell above the geometry loop.
            if (ny > -.7 && nx * nx + ny * ny + nz * nz < 1) mask[h + 1] = 1;
          }
        }
        if (room) break;
      }
      for (const child of branch.children ?? []) visit(child);
    }
    for (let i = cx - 8; i <= cx + 8; i++) {
      for (let j = cz - 8; j <= cz + 8; j++) {
        const key = i + ',' + j;
        if (!origins.has(key)) origins.set(key, tunnelsFromChunk(BigInt(i) * xSalt ^ BigInt(j) * zSalt ^ worldSeed, i, j));
        for (const branch of origins.get(key)) visit(branch);
      }
    }
    masks.set(key, mask);
    return mask;
  };
}
