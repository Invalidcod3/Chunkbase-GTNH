// GTNH 2.8.4 / GT5U 5.09.51.482, OreMixes in registration order.
// O = Overworld, N = Nether, E = End, T = Twilight, A = End asteroid.
// Even space-only mixes occupy slots in the global roll. Heights apply to veins only.
import {XstrRandom} from './random.js';
import {rankPointOutcomes} from './point-verification.js';

// Overworld rows also record primary material ID, size and density from 2.8.4.
const layers = [
  ['naquadah', 30, 'A'],
  ['lignite', 160, 'O', 80, 210, 538, 32, 7],
  ['coal', 80, 'OT', 30, 80, 535, 32, 5],
  ['magnetite', 160, 'OT', 60, 180, 870, 32, 2],
  ['gold', 160, 'OETA', 30, 60, 870, 32, 2],
  ['iron', 120, 'ONT', 10, 40, 930, 24, 3],
  ['cassiterite', 50, 'OETA', 60, 220, 57, 24, 4],
  ['tetrahedrite', 70, 'NEA', 80, 120],
  ['netherquartz', 80, 'N', 40, 80],
  ['sulfur', 100, 'N', 5, 20],
  ['copper', 80, 'ONEA', 5, 60, 855, 24, 3],
  ['bauxite', 80, ''],
  ['salts', 50, 'OT', 50, 70, 944, 24, 2],
  ['redstone', 60, 'ON', 5, 40, 810, 24, 2],
  ['soapstone', 40, 'OT', 20, 50, 877, 16, 2],
  ['nickel', 40, 'ETA', 10, 40],
  ['platinum', 5, 'A'],
  ['pitchblende', 40, ''],
  ['monazite', 30, ''],
  ['molybdenum', 5, 'NETA', 20, 50],
  ['tungstate', 10, 'A'],
  ['sapphire', 60, 'T', 10, 25],
  ['manganese', 20, 'ONA', 20, 30, 831, 16, 2],
  ['quartz', 20, 'N', 80, 120],
  ['diamond', 40, 'OT', 5, 20, 865, 16, 1],
  ['olivine', 60, 'TA', 10, 25],
  ['apatite', 60, 'OT', 40, 60, 530, 16, 2],
  ['galena', 40, ''],
  ['lapis', 40, 'OTA', 20, 50, 524, 16, 4],
  ['beryllium', 30, 'NEA', 5, 30],
  ['uranium', 20, ''],
  ['oilsand', 40, 'O', 50, 80, 878, 16, 5],
  ['neutronium', 10, ''],
  ['aquaignis', 16, 'T', 5, 20],
  ['terraaer', 16, 'T', 5, 20],
  ['perditioordo', 16, 'T', 5, 20],
  ['coppertin', 80, 'O', 80, 200, 855, 24, 3],
  ['titaniumchrome', 16, ''],
  ['mineralsand', 80, 'O', 50, 60, 935, 24, 3],
  ['garnettin', 80, 'O', 50, 60, 937, 24, 3],
  ['kaolinitezeolite', 60, 'O', 50, 70, 929, 16, 4],
  ['mica', 20, 'O', 20, 40, 924, 16, 2],
  ['dolomite', 40, 'O', 150, 200, 914, 24, 4],
  ['platinumchrome', 10, ''],
  ['iridiummytryl', 10, ''],
  ['osmium', 10, ''],
  ['saltpeterelectrotine', 40, 'N', 5, 45],
  ['desh', 30, ''],
  ['draconium', 40, ''],
  ['quantium', 30, ''],
  ['callistoice', 40, ''],
  ['mytryl', 40, ''],
  ['ledox', 30, ''],
  ['oriharukon', 40, ''],
  ['blackplutonium', 40, ''],
  ['infusedgold', 30, ''],
  ['niobium', 60, ''],
  ['tungstenirons', 16, ''],
  ['uraniumgtnh', 60, ''],
  ['vanadiumgold', 60, ''],
  ['netherstar', 60, ''],
  ['garnet', 40, ''],
  ['rareearth', 40, ''],
  ['richnuclear', 5, ''],
  ['heavypentele', 60, ''],
  ['europa', 110, ''],
  ['europacore', 5, ''],
  ['secondlanthanid', 10, ''],
  ['quartzspace', 20, ''],
  ['rutile', 8, ''],
  ['tfgalena', 40, 'T', 5, 20],
  ['luvtantalite', 10, ''],
  ['certusquartz', 60, ''],
  ['infinitycatalyst', 15, ''],
  ['cosmicneutronium', 15, ''],
  ['dilithium', 30, ''],
  ['naquadria', 40, ''],
  ['awakeneddraconium', 20, ''],
  ['tengam', 80, ''],
].map(([name,weight,flags,minY,maxY,primary,size,density]) =>
  ({id:'ore.mix.'+name,weight,flags,minY,maxY,primary,size,density}));

// GT subtracts weights until <= 0, so the first range includes both 0 and
// its upper bound. Asteroids continue forward until an eligible layer is found.
const total = layers.reduce((sum,layer) => sum+layer.weight,0);
const byRoll = new Array(total), asteroidByRoll = new Array(total);
let upper = 0, first = 0, firstAsteroid = 0;
for (const layer of layers) {
  upper += layer.weight;
  byRoll.fill(layer,first,upper+1);
  first = upper+1;
  if (layer.flags.includes('A')) {
    asteroidByRoll.fill(layer,firstAsteroid,upper+1);
    firstAsteroid = upper+1;
  }
}

const flags = {overworld:'O',nether:'N',end:'E',twilight:'T',endAsteroid:'A'};

// Reuse names, colours and icons by ID only. A custom pack with a different
// roster or weights must keep its own selector, not a stock global registry.
export function matchLegacyLayers(dimension, entries, getDisplay) {
  const flag = flags[dimension];
  if (!flag || !entries) return null;
  const expected = layers.filter(layer => layer.flags.includes(flag));
  if (entries.length !== expected.length) return null;
  const displays = new Map();
  for (const entry of entries) {
    const display = getDisplay(entry);
    const layer = expected.find(l => display?.id === (flag==='A' ? 'asteroid.vein:' : '')+l.id);
    if (!layer || layer.weight !== entry.weight || displays.has(layer.id)) return null;
    displays.set(layer.id, flag==='A' ? display :
      {...display,minY:layer.minY,maxY:layer.maxY,configuredHeight:true});
  }
  return displays;
}

export function matchLegacyAsteroids(end, profile) {
  const config = end?.config ?? profile;
  if (!config?.enabled || config.probability!==4 || config.minY!==50 || config.maxY!==100) return null;
  const stones = end ? end.materials.map(stone=>stone.veins) : profile.materials;
  const display = end ? entry=>entry.display : entry=>({id:'asteroid.vein:'+entry.name});
  let displays;
  for (const entries of stones) {
    displays = matchLegacyLayers('endAsteroid',entries,display);
    if (!displays) return null;
  }
  return displays;
}

// GT re-seeds placement for every mix in every possible first chunk.
function placeInChunk(packed, layer, x, z, dx, dz, stoneTop, hasStone) {
  const random = new XstrRandom(packed ^ BigInt(layer.primary));
  const base = layer.minY + random.nextInt(layer.maxY-layer.minY-5);
  const west = x-random.nextInt(layer.size), east = x+16+random.nextInt(layer.size);
  const left = x+dx*16, top = z+dz*16;
  const x0 = Math.max(west,left+2), x1 = Math.min(east,left+18);
  const north = z-random.nextInt(layer.size), south = z+16+random.nextInt(layer.size);
  const z0 = Math.max(north,top+2), z1 = Math.min(south,top+18);
  const overlap = x0<x1 && z0<z1;
  // Outside the vein GT tests local (7,9) at the base. The fast map pass
  // approximates an overlap by one column. Verification tests each rolled block.
  if (hasStone) {
    if (!overlap) return hasStone(left+7,base,top+9) ? base : null;
  } else {
    const ceiling = overlap ? stoneTop(Math.floor((x0+x1-1)/2),Math.floor((z0+z1-1)/2))
      : stoneTop(left+7,top+9);
    if (!Number.isFinite(ceiling)) return undefined;
    if (!overlap) return base<=ceiling ? base : null;
    if (base-1>ceiling) return null;
  }
  const distance = Math.floor(Math.sqrt(2+dx*dx+dz*dz));
  const density = Math.max(1,Math.trunc(layer.density/distance));
  for (let px=x0;px<x1;px++) {
    const bx = Math.max(1,Math.trunc(Math.max(px-west,east-px)/density));
    for (let pz=z0;pz<z1;pz++) {
      const bz = Math.max(1,Math.trunc(Math.max(pz-north,south-pz)/density));
      const rolled = random.nextInt(bz)===0 || random.nextInt(bx)===0 ||
        (random.nextInt(7)===0 && (random.nextInt(bz)===0 || random.nextInt(bx)===0));
      if (rolled && (!hasStone || hasStone(px,base-1,pz))) return base;
    }
  }
  return null;
}

function tryLegacyVein(packed, displays, x, z, dx, dz, stoneTop, hasStone) {
  const random = new XstrRandom(packed);
  random.nextInt(100); // oreveinPercentage=100 still advances the same stream.
  let failures = 0;
  for (let i=0;i<64;i++) {
    const layer = byRoll[random.nextInt(total)], display = displays.get(layer.id);
    if (!display) continue;
    if (!stoneTop && !hasStone) return display;
    const base = placeInChunk(packed,layer,x,z,dx,dz,stoneTop,hasStone);
    if (base===undefined) return undefined;
    if (base!==null) return {...display,candidateMinY:base-1,candidateMaxY:base+7,
      ...(failures ? {heightRerolls:failures} : {})};
    if (++failures===8) break;
  }
  return null;
}

export function selectLegacyVein(packed, displays, stoneTop, x, z) {
  let result = tryLegacyVein(packed,displays,x,z,-2,-2,stoneTop);
  if (result===null && stoneTop) result = tryLegacyVein(packed,displays,x,z,0,0,stoneTop);
  return result===undefined ? tryLegacyVein(packed,displays) : result;
}

export async function verifyLegacyVein({packed,displays,x,z,stoneTop,hasStone,signal,yieldTask,now}) {
  const trials=[];
  let deadline=now()+16;
  for (let dz=-2;dz<=2;dz++) for (let dx=-2;dx<=2;dx++) {
    if (signal?.aborted) throw Error('CANCELLED');
    const draw=tryLegacyVein(packed,displays,x-8,z-8,dx,dz,stoneTop,hasStone);
    if (draw===undefined) return undefined;
    trials.push(draw && {...draw,x,z,kind:'ORE_VEIN',source:'PREDICTED',size:16,certainty:'POSSIBLE'});
    if (now()>=deadline) { await yieldTask(); deadline=now()+16; }
  }
  if (signal?.aborted) throw Error('CANCELLED');
  // Only the seed chunk can cache a failed vein as empty. Reuse its outcome
  // for failed neighbours, just as the overview does for the northwest case.
  const centre=trials[12];
  for (let i=0;i<trials.length;i++) trials[i]??=centre;
  const first=trials[0];
  const options=[first,...rankPointOutcomes(trials).filter(m=>m?.id!==first?.id)].slice(0,5);
  const orderCounts=options.map(m=>trials.filter(t=>t?.id===m?.id).length);
  return {basis:hasStone?'legacyOreTerrain':'legacyOreHeights',options,orderCounts};
}

function rollLegacyAsteroid(seed,cx,cz) {
  // Each product of two Java ints overflows before promotion to long.
  const random = new XstrRandom(seed + BigInt(Math.imul(cx,cx))*91777n
    + BigInt(Math.imul(cz,cz))*137413n + BigInt(Math.imul(cx,cz))*1853n
    + BigInt(cx)*3n + BigInt(cz)*17n);
  if (random.nextInt(300)!==0) return null;
  for (let i=0;i<64;i++) {
    const layer = asteroidByRoll[random.nextInt(total)];
    if (!layer) continue;
    const x=cx*16+random.nextInt(16), y=50+random.nextInt(150), z=cz*16+random.nextInt(16);
    // The legacy size parameter counts interpolation steps, not diameter.
    // The Y centre varies from y-2 to y, with a half-height below 13.
    return {rock:{id:layer.id,x,y,z,size:200,legacyAsteroid:true,certainty:'POSSIBLE'},random};
  }
  return null;
}

export function selectLegacyAsteroid(seed,cx,cz) {
  return rollLegacyAsteroid(seed,cx,cz)?.rock ?? null;
}

// Both providers verify their own marker first. Keep the RNG and block volume
// out of viewport results, even when a viewport contains just one marker.
export async function verifyLegacyAsteroid(seed,marker,context) {
  const {rock,random}=rollLegacyAsteroid(seed,Math.floor(marker.x/16),Math.floor(marker.z/16));
  const {replayLegacyAsteroid}=await import('./asteroid-blocks.js');
  const asteroid=await replayLegacyAsteroid(rock,random,context);
  if (!asteroid) return {basis:'legacyAsteroidEmpty',options:[null]};
  return {basis:'legacyAsteroid',options:[marker],asteroid};
}
