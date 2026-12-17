// GTNH 2.8.4 / GT5U 5.09.51.482, OreMixes in registration order.
// O = Overworld, N = Nether, E = End, T = Twilight, A = End asteroid.
// Even space-only mixes occupy slots in the global roll. Heights apply to veins only.
import {XstrRandom} from './random.js';

const layers = [
  ['naquadah', 30, 'A'],
  ['lignite', 160, 'O', 80, 210],
  ['coal', 80, 'OT', 30, 80],
  ['magnetite', 160, 'OT', 60, 180],
  ['gold', 160, 'OETA', 30, 60],
  ['iron', 120, 'ONT', 10, 40],
  ['cassiterite', 50, 'OETA', 60, 220],
  ['tetrahedrite', 70, 'NEA', 80, 120],
  ['netherquartz', 80, 'N', 40, 80],
  ['sulfur', 100, 'N', 5, 20],
  ['copper', 80, 'ONEA', 5, 60],
  ['bauxite', 80, ''],
  ['salts', 50, 'OT', 50, 70],
  ['redstone', 60, 'ON', 5, 40],
  ['soapstone', 40, 'OT', 20, 50],
  ['nickel', 40, 'ETA', 10, 40],
  ['platinum', 5, 'A'],
  ['pitchblende', 40, ''],
  ['monazite', 30, ''],
  ['molybdenum', 5, 'NETA', 20, 50],
  ['tungstate', 10, 'A'],
  ['sapphire', 60, 'T', 10, 25],
  ['manganese', 20, 'ONA', 20, 30],
  ['quartz', 20, 'N', 80, 120],
  ['diamond', 40, 'OT', 5, 20],
  ['olivine', 60, 'TA', 10, 25],
  ['apatite', 60, 'OT', 40, 60],
  ['galena', 40, ''],
  ['lapis', 40, 'OTA', 20, 50],
  ['beryllium', 30, 'NEA', 5, 30],
  ['uranium', 20, ''],
  ['oilsand', 40, 'O', 50, 80],
  ['neutronium', 10, ''],
  ['aquaignis', 16, 'T', 5, 20],
  ['terraaer', 16, 'T', 5, 20],
  ['perditioordo', 16, 'T', 5, 20],
  ['coppertin', 80, 'O', 80, 200],
  ['titaniumchrome', 16, ''],
  ['mineralsand', 80, 'O', 50, 60],
  ['garnettin', 80, 'O', 50, 60],
  ['kaolinitezeolite', 60, 'O', 50, 70],
  ['mica', 20, 'O', 20, 40],
  ['dolomite', 40, 'O', 150, 200],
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
].map(([name,weight,flags,minY,maxY]) => ({id:'ore.mix.'+name,weight,flags,minY,maxY}));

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

export function selectLegacyVein(packed, displays) {
  const random = new XstrRandom(packed);
  random.nextInt(100); // oreveinPercentage=100 still advances the same stream.
  for (let i=0;i<64;i++) {
    const display = displays.get(byRoll[random.nextInt(total)].id);
    if (display) return display;
  }
  return null;
}

export function selectLegacyAsteroid(seed,cx,cz) {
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
    return {id:layer.id,x,y,z,size:200,legacyAsteroid:true,certainty:'POSSIBLE'};
  }
  return null;
}
