import { XstrRandom, long, parseSeed } from './random.js';
import { validateBounds } from './native.js';
import { validateResources } from './resources.js';
import {asteroidDimensions,validateAsteroidResources,selectAsteroidResource,selectGeneratedEndAsteroid,
  createFreshEndClassifier,supportsEndReplay,verifyEndAsteroid} from './asteroid-resources.js';
import { oreGenerator, supportsOreTerrain } from './overworld.js';
import {matchLegacyLayers, matchLegacyAsteroids, selectLegacyVein, selectLegacyAsteroid, verifyLegacyVein, verifyLegacyAsteroid} from './legacy-ores.js';
import { oreHeightLayers } from '../data/overworld-ore-heights.js';
import { twilightOreLayers } from '../data/twilight-ore-heights.js';
import { netherOreLayers } from '../data/nether-ore-heights.js';

export { XstrRandom };

function hashInt(hash, value) {
  for (const shift of [24,16,8,0])
    hash = long((hash ^ BigInt((value >> shift << 24) >> 24)) * 0x100000001b3n);
  return hash;
}
export function oreSelectionSeed(seed, attempt = 0) {
  let hash = 0xcbf29ce484222325n;
  for (let shift = 56n; shift >= 0n; shift -= 8n)
    hash = long((hash ^ BigInt.asIntN(8, seed >> shift)) * 0x100000001b3n);
  if (attempt) return hashInt(hash, attempt);
  for (let i = 0; i < 4; i++) hash = long(hash * 0x100000001b3n);
  return hash;
}
function veinSeed(seed,id,cx,cz) {
  return long(seed<<16n) ^ ((BigInt(id)&255n)<<56n | (BigInt(cx)&0xfffffffn)<<28n | BigInt(cz)&0xfffffffn);
}
function drawOre(entries, total, selection) {
  let roll = new XstrRandom(selection).nextInt(total);
  return entries.find(entry => (roll -= entry.weight) < 0);
}
// The ore base is the game's first placement draw after mixing the primary material ID.
function oreBaseForTerrain(layer, selection, dimension) {
  // Twilight's waterline is Y31. Limit this coarse test to draws within one
  // block of it or higher; below this, local cavities dominate the uncertainty.
  if (!layer) return null;
  const threshold = dimension==='twilight' ? 30 : dimension==='overworld' ? 80 : 0;
  if (layer.maxY-6 < threshold || (dimension==='overworld' && layer.maxY-layer.minY < 64 && layer.minY < threshold)) return null;
  const base = layer.minY + new XstrRandom(hashInt(selection, layer.primary)).nextInt(layer.maxY - layer.minY - 5);
  return base >= threshold ? base : null;
}
function matchHeightLayers(entries, displays, table) {
  // Old resource packs can still predict the first draw. Only apply the captured
  // GTNH heights when the whole ordered ore registry matches the verified pack.
  if (entries?.length !== table.length) return null;
  const layers = new Map();
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i], layer = table[i];
    const display = displays[entry.display];
    if (entry.weight !== layer.weight || display?.id !== layer.id
      || display.minY !== (layer.profileMin ?? Math.max(0,layer.minY-6))
      || display.maxY !== (layer.profileMax ?? layer.maxY-6)) return null;
    layers.set(entry, layer);
  }
  return layers;
}
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const generationFields = ['id','minY','maxY','size','density','primary'];

function orePlacement(entries, displays, table) {
  if (!entries?.some(entry => entry.weight > 0)) return null;
  if (!entries.some(entry => entry.weight > 0 && Object.hasOwn(entry, 'generation'))) {
    const layers = matchHeightLayers(entries, displays, table);
    return layers && {layers, stock:true};
  }

  // Every candidate can affect the retries. Keep the seed draw available if
  // a dimension contains incomplete or unusable placement data.
  const layers = new Map();
  let stock = entries.length === table.length;
  for (const [index, entry] of entries.entries()) {
    if (entry.weight === 0) {
      stock = false;
      continue;
    }
    const layer = entry.generation;
    if (typeof layer?.id !== 'string' || !layer.id
        || (entry.display !== null && displays[entry.display].id !== layer.id)
        || !integer(layer.minY, 0, 255) || !integer(layer.maxY, layer.minY+6, 255)
        || !integer(layer.size, 1, 32767) || !integer(layer.density, 1, 32767)
        || !integer(layer.primary, -2147483648, 2147483647)) return null;

    // The observed point results apply to the ordered GTNH 2.9.2 registry.
    const expected = table[index];
    stock = stock && entry.display !== null && entry.weight === expected.weight
      && generationFields.every(field => layer[field] === expected[field]);
    layers.set(entry, layer);
  }
  return {layers, stock};
}

// Optional terrain can fail to load independently of the resource registry.
export async function loadOptionalOreTerrain(load, signal) {
  let value;
  try {
    value = await load();
  } catch (error) {
    if (error?.message === 'CANCELLED') throw error;
  }
  if (signal?.aborted) throw Error('CANCELLED');
  return value;
}
const intCast = v => Math.max(-2147483648, Math.min(2147483647, Math.trunc(v)));
const f = Math.fround;
export function fluidAmounts(config, random) {
  // Roots are exported by the JVM to avoid Math.pow differences between engines.
  const v = Math.max(config.minRoot, random.nextInt(config.drawBound) + random.nextDouble());
  const square = v * v, fourth = square * square;
  const average = intCast(v * fourth / 100); // GTUtility.powInt(v, 5), exact operation order.
  return Array.from({ length: 64 }, () => Math.max(0, Math.trunc(intCast(f(f(average) * f(.75 + f(random.nextFloat() / 2)))) / 5000)));
}

export function validateProspectingProfile(profile) {
  if (profile?.schemaVersion !== 1 || !['EQUAL_SPACING','LEGACY'].includes(profile.orePattern)
      || !Array.isArray(profile.dimensions) || profile.dimensions.length > 128 || !profile.ores || typeof profile.ores !== 'object')
    throw new Error('资源配置包格式无效');
  const ids = new Set();
  for (const d of profile.dimensions) {
    if (!integer(d.id, -2147483648, 2147483647) || ids.has(d.id)) throw new Error('资源配置维度无效');
    ids.add(d.id);
    if (d.ores !== undefined) {
      if (!integer(d.oreChance, 0, 100) || !Array.isArray(d.ores) || d.ores.length > 4096) throw new Error('矿脉配置无效');
      let total = 0;
      for (const entry of d.ores) {
        if (!integer(entry.weight, 0, 2147483647) || (entry.display !== null && !Object.hasOwn(profile.ores, entry.display))) throw new Error('矿脉权重或显示信息无效');
        total += entry.weight;
        if (entry.display !== null) validateResources([{...profile.ores[entry.display],kind:'ORE_VEIN',source:'PREDICTED',size:16,x:8,z:8}], 'ORES');
      }
      if (total > 2147483647) throw new Error('矿脉总权重超出支持范围');
    }
    if (d.fluids !== undefined) {
      if (!Array.isArray(d.fluids) || d.fluids.length > 1024 || !integer(d.fluidWeight, 1, 2147483647)) throw new Error('流体权重无效');
      for (const entry of d.fluids) {
        if (!integer(entry.weight, 0, 2147483647) || !integer(entry.drawBound, 1, 2147483647) || !Number.isFinite(entry.minRoot) || entry.minRoot < 0) throw new Error('流体产量配置无效');
        if (entry.display !== null) validateResources([{...entry.display,kind:'FLUID_FIELD',source:'INITIAL',size:128,x:0,z:0,amounts:Array(64).fill(0)}], 'FLUID');
      }
    }
  }
  return profile;
}

export function createProspectingProvider(input, dimensionIds, { asteroidProfile, yieldTask = () => new Promise(r => setTimeout(r,0)), now = () => performance.now() } = {}) {
  // Clone once: later configuration edits cannot silently change an installed profile.
  const profile = validateProspectingProfile(structuredClone(input));
  const equalSpacing = profile.orePattern === 'EQUAL_SPACING';
  const veinChunk = v => (equalSpacing ? (v%3+3)%3 : Math.abs(v)%3) === 1;
  const ap=asteroidProfile?validateAsteroidResources(structuredClone(asteroidProfile)):null;
  const asteroidDefs=new Map(ap?.dimensions.map(d=>[d.id,d])||[]);
  const ids = {...dimensionIds}, dimensions = new Map(profile.dimensions.map(d => [d.id,d]));
  const legacyOres = new Map();
  for (const key of ['overworld','nether','end','twilight']) {
    const dim = dimensions.get(ids[key]);
    if (dim?.oreChance===100)
      legacyOres.set(key,matchLegacyLayers(key,dim.ores,entry=>profile.ores[entry.display]));
  }
  const legacyEnd = matchLegacyAsteroids(asteroidDefs.get(ids.end));
  const placements = {
    overworld: orePlacement(dimensions.get(ids.overworld)?.ores, profile.ores, oreHeightLayers),
    twilight: orePlacement(dimensions.get(ids.twilight)?.ores, profile.ores, twilightOreLayers),
    nether: orePlacement(dimensions.get(ids.nether)?.ores, profile.ores, netherOreLayers),
  };
  let netherSeed, netherTerrain;
  async function verifyOrePoint(q,{signal,getBiomeProvider}={}) {
    validateBounds(q.bounds,1);
    if(signal?.aborted)throw Error('CANCELLED');
    const seed=BigInt(parseSeed(q.seed)), x=q.bounds.minX, z=q.bounds.minZ, id=ids[q.dimension];
    if (q.dimension==='end' && q.mode==='ORES' && legacyEnd &&
        (oreGenerator(q.config)==='gt-2.8.4' || supportsEndReplay(asteroidDefs.get(id),legacyEnd))) {
      const points=await predictResources(q,{signal});
      if (!points) return null;
      const [point]=points;
      if (point?.legacyAsteroid) return verifyLegacyAsteroid(seed,point,{signal,yieldTask,now});
      if (point?.kind==='ASTEROID_VEIN')
        return verifyEndAsteroid(seed,point,point.id.slice('asteroid.vein:'.length),{signal,yieldTask,now});
      return {basis:'seed',options:[point??null]};
    }
    if (!supportsOreTerrain(q.dimension,q.config) || q.mode!=='ORES'
        || (x-8)%16 || (z-8)%16) return undefined;
    const legacy=oreGenerator(q.config)==='gt-2.8.4';
    const displays=legacy && legacyOres.get(q.dimension);
    const placement=placements[q.dimension];
    if (legacy ? !displays || q.config.oreTerrainCheck===false : !placement?.layers) return undefined;
    if (q.config?.dimensionIds?.[q.dimension] !== undefined && q.config.dimensionIds[q.dimension] !== id)
      throw new Error('维度 ID 已改变，请重新导出匹配的资源配置包');
    const {oreChance,ores}=dimensions.get(id);
    const cx=(x-8)/16,cz=(z-8)/16,packed=veinSeed(seed,id,cx,cz);
    if (!veinChunk(cx) || !veinChunk(cz) || new XstrRandom(packed).nextInt(100)>=oreChance)
      return {basis:'seed',options:[null]};
    if (legacy) {
      const biome=await loadOptionalOreTerrain(()=>getBiomeProvider?.(),signal);
      const params={packed,displays,x,z,signal,yieldTask,now};
      // Discard partial runs if the optional terrain fails. Do not mix
      // block-based trials, height estimates or the modern observed table.
      const full=await loadOptionalOreTerrain(async()=>{
        const hasStone=await biome?.legacyOreHostProbe?.(q,signal);
        if (hasStone) return verifyLegacyVein({...params,hasStone});
      },signal);
      if (full) return full;
      const heights=await loadOptionalOreTerrain(async()=>{
        const stoneTop=await biome?.legacyOreTerrainSampler?.(q);
        if (stoneTop) return verifyLegacyVein({...params,stoneTop});
      },signal);
      if (heights) return heights;
      const first=selectLegacyVein(packed,displays);
      return {basis:'oreFirstDraw',options:[first && {...first,x,z,kind:'ORE_VEIN',source:'PREDICTED',size:16,certainty:'POSSIBLE'}]};
    }
    const total=ores.reduce((n,e)=>n+e.weight,0);
    const display=entry=>entry.display===null ? undefined
      : {...profile.ores[entry.display],kind:'ORE_VEIN',source:'PREDICTED',size:16,x,z};
    const {verifyOreOrders}=await import('./ore-verification.js');
    const biome=q.dimension==='nether' ? null : await loadOptionalOreTerrain(()=>getBiomeProvider?.(),signal);
    function candidate(attempt) {
      const selection=oreSelectionSeed(packed,attempt),entry=drawOre(ores,total,selection);
      const layer=placement.layers.get(entry),random=new XstrRandom(hashInt(selection,layer.primary));
      const base=layer.minY+random.nextInt(layer.maxY-layer.minY-5);
      // GT starts block placement with the state left after drawing all four edges.
      return {marker:display(entry),base,west:x-8-random.nextInt(layer.size),east:x+8+random.nextInt(layer.size),
        north:z-8-random.nextInt(layer.size),south:z+8+random.nextInt(layer.size),
        density:q.dimension==='nether'?layer.density:undefined,placementState:random.state};
    }
    const result=await verifyOreOrders({q,seed:String(seed),id,x,z,signal,biome,getBiomeProvider,candidate,yieldTask,
      standard:placement.stock && equalSpacing && oreChance===100 && id==={overworld:0,nether:-1,twilight:7}[q.dimension],
      displayForId:key=>{const entry=ores.find(e=>placement.layers.get(e).id===key);return entry && display(entry);}});
    if(result===undefined && q.dimension==='overworld') {
      const first=candidate(0).marker;
      return first ? {basis:'oreFirstDraw',options:[first]} : null;
    }
    return result;
  }
  async function predictResources(q, { signal, getBiomeProvider, onTerrainFallback } = {}) {
    const seed = BigInt(parseSeed(q.seed)); validateBounds(q.bounds, 16777216);
    if (!['ORES','FLUID'].includes(q.mode)) throw new Error('未知资源图层');
    if (signal?.aborted) throw new Error('CANCELLED');
    const id = ids[q.dimension], d = dimensions.get(id);
    if (!d || !Object.hasOwn(ids,q.dimension)) return null;
    if (q.config?.dimensionIds?.[q.dimension] !== undefined && q.config.dimensionIds[q.dimension] !== id)
      throw new Error('维度 ID 已改变，请重新导出匹配的资源配置包');
    const fluids = q.mode === 'FLUID', entries = fluids ? d.fluids : d.ores;
    const asteroid=fluids?null:asteroidDefs.get(id);
    if(!fluids&&asteroidDimensions.has(q.dimension)&&!asteroid)throw new Error('缺少已校准的小行星资源配置，请重新采集并安装资源包');
    if (!entries?.length&&!asteroid) return null;
    const oldGT = !fluids && oreGenerator(q.config)==='gt-2.8.4';
    const legacy = oldGT && legacyOres.get(q.dimension);
    const legacyAsteroids = oldGT && q.dimension==='end' && legacyEnd;
    const isVoid=asteroid?.routing==='end'?createFreshEndClassifier(seed,ap.end,q.config):()=>true;
    const stride = fluids ? 8 : 1, b = q.bounds, result = [];
    const minX = Math.floor(b.minX / (16*stride))*stride, minZ = Math.floor(b.minZ / (16*stride))*stride;
    const endX = Math.floor((b.maxX-1) / (16*stride))*stride, endZ = Math.floor((b.maxZ-1) / (16*stride))*stride;
    if (((endX-minX)/stride+1)*((endZ-minZ)/stride+1)>65536)
      throw new Error('资源查询区块过多，请放大地图或缩小导出范围');
    const total = fluids ? d.fluidWeight : (entries||[]).reduce((n,e) => n + e.weight,0);
    const twilight = q.dimension === 'twilight';
    const nether = q.dimension === 'nether';
    const heightLayers = placements[q.dimension]?.layers;
    const terrainRequested = !fluids && q.config?.oreTerrainCheck !== false && supportsOreTerrain(q.dimension, q.config);
    const useHeights = terrainRequested && !oldGT && heightLayers && (nether || getBiomeProvider);
    const unavailable = twilight ? 'biome-provider' : 'overworld-terrain';
    let stoneTop;
    if (terrainRequested && !(oldGT ? legacy : heightLayers)) onTerrainFallback?.('ore-table');
    else if (terrainRequested && legacy) {
      const sample = await loadOptionalOreTerrain(async()=>{
        const provider = await getBiomeProvider?.();
        return provider?.legacyOreTerrainSampler?.(q);
      },signal);
      if (typeof sample!=='function') onTerrainFallback?.(unavailable);
      else stoneTop = (x,z)=>{
        try {
          const height = sample(x,z);
          if (Number.isFinite(height)) return height;
        } catch (error) {
          if (signal?.aborted || error?.message==='CANCELLED') throw Error('CANCELLED');
        }
        onTerrainFallback?.(unavailable);
        stoneTop = undefined;
        return null;
      };
    } else if (terrainRequested && !nether && !getBiomeProvider) onTerrainFallback?.(unavailable);
    const seedText = seed.toString();
    // Validate the full footprint above. Only ordinary equal-spacing veins
    // form this grid. End routing still needs to inspect each chunk.
    const grid = !fluids && !asteroid && equalSpacing;
    const first = v => grid ? v + ((1-v)%3+3)%3 : v;
    const startX = first(minX), step = grid ? 3 : stride;
    let canHostOre;
    let deadline = now()+16;
    for (let cz=first(minZ);cz<=endZ;cz+=step) for(let cx=startX;cx<=endX;cx+=step) {
      // GT5U tried asteroids independently of island routing. The air check
      // needs actual blocks, so both layers report seed candidates only.
      const rock = legacyAsteroids && selectLegacyAsteroid(seed,cx,cz);
      if (rock && rock.x>=b.minX && rock.x<b.maxX && rock.z>=b.minZ && rock.z<b.maxZ) {
        const display = legacyAsteroids.get(rock.id);
        result.push({...display,...rock,id:display.id,kind:'ASTEROID_VEIN',source:'PREDICTED',
          minY:rock.y-15,maxY:rock.y+13});
      }
      if (fluids) {
        const random = new XstrRandom(seed + BigInt(id)*2n + BigInt(cx>>3) + 8267n*BigInt(cz>>3));
        let roll = random.nextInt(1000), chosen;
        for (const entry of entries) {
          const weight = Math.trunc(Math.imul(entry.weight,1000) / total);
          if (roll <= weight) { chosen=entry; break; } // Inclusive even at zero weight, as in GT.
          roll -= weight;
        }
        if (chosen?.display) result.push({...chosen.display,kind:'FLUID_FIELD',source:'INITIAL',x:cx*16,z:cz*16,size:128,amounts:fluidAmounts(chosen,random)});
      } else if(asteroid&&isVoid(cx,cz)) {
        const deposit=!legacyAsteroids && (q.dimension==='end'
          ? selectGeneratedEndAsteroid(seed,cx,cz,asteroid)
          : selectAsteroidResource(seed,id,cx,cz,asteroid));
        if(deposit&&deposit.x>=b.minX&&deposit.x<b.maxX&&deposit.z>=b.minZ&&deposit.z<b.maxZ)
          result.push({...deposit,certainty:asteroid.routing==='end'?'EXACT_FRESH_END':'POSSIBLE'});
      } else if ((grid || (veinChunk(cx) && veinChunk(cz))) && !(rock && rock.x===cx*16+8 && rock.z===cz*16+8)) {
        // One marker per X/Z. Prefer the asteroid at an identical position.
        if (legacy) {
          const packed = veinSeed(seed,id,cx,cz);
          const display = selectLegacyVein(packed,legacy,stoneTop,cx*16,cz*16);
          if (display) result.push({...display,kind:'ORE_VEIN',source:'PREDICTED',size:16,
            x:cx*16+8,z:cz*16+8,certainty:'POSSIBLE'});
        } else if (total>0) {
          const oreSeed = veinSeed(seed,id,cx,cz);
          if (new XstrRandom(oreSeed).nextInt(100) < d.oreChance) {
            let selection = oreSelectionSeed(oreSeed);
            let entry = drawOre(entries, total, selection);
            let rerolls = 0;
            const x = cx*16+8, z = cz*16+8;
            // A calibrated Nether draw also gives the candidate's vertical placement,
            // including when the terrain retry option is off.
            let baseY = (useHeights || (nether && heightLayers))
              ? oreBaseForTerrain(heightLayers.get(entry), selection, q.dimension) : null;
            if (useHeights && baseY !== null) {
              if (!canHostOre) {
                if (nether) {
                  if(netherSeed!==seedText) {
                    const {createNetherOreTerrain}=await import('./nether-ore-terrain.js');
                    if(signal?.aborted)throw new Error('CANCELLED');
                    netherTerrain=createNetherOreTerrain(seedText);
                    netherSeed=seedText;
                  }
                  canHostOre=netherTerrain.canHostOre;
                } else {
                  const ceilingAt = await loadOptionalOreTerrain(async()=>{
                    const provider=await getBiomeProvider();
                    return provider?.oreTerrainSampler?.(q);
                  },signal);
                  if (!ceilingAt) onTerrainFallback?.(unavailable);
                  canHostOre = ceilingAt ? (px,pz,base)=>base-1<=ceilingAt(px,pz,base-1) : ()=>true;
                }
                if (signal?.aborted) throw new Error('CANCELLED');
              }
              while (baseY !== null && !canHostOre(x,z,baseY)) {
                if (++rerolls >= 8) { entry = null; break; }
                selection = oreSelectionSeed(oreSeed, rerolls);
                entry = drawOre(entries, total, selection);
                baseY = oreBaseForTerrain(heightLayers.get(entry), selection, q.dimension);
              }
            }
            if (entry?.display != null) {
              const layer = (twilight || nether) && heightLayers?.get(entry);
              result.push({...profile.ores[entry.display],kind:'ORE_VEIN',source:'PREDICTED',size:16,x,z,
                ...(layer ? {minY:layer.minY,maxY:layer.maxY,configuredHeight:true} : {}),
                ...(nether && baseY !== null ? {candidateMinY:Math.max(0,baseY-1),candidateMaxY:Math.min(255,baseY+7)} : {}),
                ...(rerolls ? {heightRerolls:rerolls} : {}),...(asteroid?.routing==='end'?{certainty:'EXACT_FRESH_END'}:{})});
            }
          }
        }
      }
      if(now()>=deadline) { await yieldTask(); if(signal?.aborted)throw new Error('CANCELLED'); deadline=now()+16; }
    }
    if(signal?.aborted)throw new Error('CANCELLED');
    return result;
  }
  return {apiVersion:1,verifyOrePoint,predictResources};
}
