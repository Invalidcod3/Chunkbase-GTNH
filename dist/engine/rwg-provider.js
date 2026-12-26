import { parseSeed } from "./random.js";
import { biomeRegistry } from "./catalog.js";
import { rwgStructures } from "./rwg-structures.js";
import { surfaceStructures, thaumcraftOresEnabled, validateSurfaceProfile, verifyRogueSite, verifyThaumcraftSite } from "./surface-structures.js";
import { createDungeonPredictor } from "./dungeons.js";
import { createDungeonNeighbours } from "./dungeon-neighbours.js";
import {terrainReader,altarSurfaceSupported,rogueGround,villageSurface,verifyModTerrain} from './structure-terrain.js';
import {unavailableSpawn} from './navigation.js';
import {createSpawnPredictor} from './spawn.js';
import {validateVillageRules} from './village-rules.js';
import {deviceBudget,deviceHints} from '../device-budget.js';
import {defaultRasterCacheBytes} from './biome-raster-cache.js';

// The site installs a calibrated engine and its environment-specific palette.
// Calls are serialized by engine/worker.js; the engine owns mutable Java state.
export function createRwgProvider(engine, profile, keys, options = {}) {
  const registry = options.registry || biomeRegistry;
  const yieldTask = options.yieldTask || (() => new Promise(resolve => setTimeout(resolve, 0)));
  const {compactMemory} = deviceBudget(deviceHints());
  const cacheLimit = options.cacheLimit ?? (compactMemory ? 512 : 4096);
  const rasterCacheBytes = options.rasterCacheBytes ?? defaultRasterCacheBytes(compactMemory);
  const now = options.now || (() => performance.now());
  if (!Number.isInteger(cacheLimit) || cacheLimit < 1) throw new Error("Invalid RWG cache limit");
  if (!Number.isInteger(rasterCacheBytes) || rasterCacheBytes < 0) throw new Error('Invalid raster cache size');
  const groups = ["snow", "cold", "hot", "wet", "small"].map(name => Int32Array.from(profile.groups[name]));
  let currentSeed;
  if(options.spawnProfile && options.spawnProfile.schemaVersion!==2 && (options.spawnProfile.schemaVersion!==1||!Array.isArray(options.spawnProfile.grassBiomes)||!options.spawnProfile.grassBiomes.length||options.spawnProfile.grassBiomes.some(id=>!Number.isInteger(id)||id<0||id>65535)))throw new Error('Invalid spawn profile');
  const shareSpawnTerrain=options.shareSpawnTerrain && typeof engine.surfaces==='function';
  const loadSpawnEngine=shareSpawnTerrain ? () => {
    let spawnSeed;
    return {
      configureSeed(seed) { spawnSeed=seed; },
      surfaces(x,z) {
        // A map query may have used another seed since a cancelled spawn replay.
        configure(spawnSeed);
        return engine.surfaces(x,z);
      },
    };
  } : options.loadSpawnEngine;
  const spawn=options.spawnProfile?.schemaVersion===2&&typeof loadSpawnEngine==='function'
    ?createSpawnPredictor(options.spawnProfile,loadSpawnEngine,{yieldTask}):null;
  const chunks = new Map();
  const displayIndices = new Map();
  const altarSites = new Map();
  // Most veins use one column. Keep one full 4096-block scan plus overlap
  // probes on desktop and scale down with the other caches on small devices.
  const oreHeightLimit = 3*cacheLimit;
  const oreHeights = new Map();
  let terrainLoading, alphaSurface;
  async function terrainForSeed(signal) {
    if(!options.loadStructureTerrain)return engine;
    terrainLoading??=Promise.resolve().then(options.loadStructureTerrain).catch(error=>{terrainLoading=undefined;throw error;});
    const terrain=await terrainLoading;
    checkSignal(signal);
    if(!alphaSurface) {
      terrain.configureSeed(currentSeed);
      alphaSurface=terrainReader({structureBlocks:terrain.surfaceBlocks},options.spawnProfile.blocks);
    }
    return terrain;
  }
  async function altarSupported(x,z,signal){
    const key=x+','+z;
    if(!altarSites.has(key)){
      if(options.loadStructureTerrain && !alphaSurface)await terrainForSeed(signal);
      altarSites.set(key,alphaSurface?altarSurfaceSupported(alphaSurface,x,z):engine.altarSurface(x,z)===0);
      if(altarSites.size>cacheLimit)altarSites.delete(altarSites.keys().next().value);
    }
    return altarSites.get(key);
  }
  const rasters = new Map();
  let rasterBytes = 0;
  const surfaceProfile = options.surfaceProfile ? validateSurfaceProfile(options.surfaceProfile) : null;
  const villageRules = validateVillageRules(options.villageProfile);
  const villageBiomes = new Set(villageRules.biomeNames);
  function villageViable(x, z) {
    if (villageRules.algorithm === 'rwg') {
      if (typeof engine.villageViable !== 'function') throw new Error('RWG 函数包尚未提供村庄地形检查');
      return engine.villageViable(x, z);
    }
    if (!villageBiomes.size) return false;
    const allowed=id=>{
      const name=villageRules.biomeNamesById?.[id];
      if(typeof name!=='string')throw new Error('Village Names 缺少实际群系名称：'+id);
      return villageBiomes.has(name);
    };
    // World.getBiomeGenForCoords uses the manager when the target chunk has
    // not been loaded yet. VN can discover a start from a neighbouring chunk.
    if(options.villageDiscoveryBiome && allowed(options.villageDiscoveryBiome(x,z)))return true;
    return allowed(biomeAt(x,z));
  }
  let dungeons=options.caveEngine?createDungeonPredictor(options.caveEngine,options.dungeonProfile,(x,z)=>engine.rawHeight(x,z),{yieldTask,now}):null;
  // A dungeon scan runs inside predictStructures' serialized, seed-configured job.
  // Route its own seed check through the provider so it keeps warm map state.
  const loadCaveEngine=options.shareDungeonTerrain && typeof engine.mask==='function' && typeof engine.rawHeight==='function'
    ? ()=>({configure,mask:(cx,cz)=>engine.mask(cx,cz),rawHeight:(x,z)=>engine.rawHeight(x,z)})
    : options.loadCaveEngine;
  const dungeonNeighbours=createDungeonNeighbours((query,signal)=>rwgStructures(query,villageViable,{signal,yieldTask,villageRules}));
  let caveLoading, roomScan;
  function biomeAt(x,z) {
    const cx=Math.floor(x/16),cz=Math.floor(z/16);
    return chunkAt(cx,cz).ids[(z-cz*16)*16+x-cx*16];
  }
  function chunkAt(cx,cz) {
    const key=`${cx}:${cz}`, cached=chunks.get(key);
    if(cached)return cached;
    const raw=engine.finalChunk(cx,cz);
    if(raw?.length!==256)throw new Error('RWG 返回了不完整的区块');
    let ids=Uint16Array.from(raw);
    // External engines can use the full Java int range. Keep their original IDs for structure rules.
    for(let i=0;i<ids.length;i++)if(ids[i] !== (raw[i]|0)){
      ids=Int32Array.from(raw);
      break;
    }
    const chunk={ids,paletteReady:false};
    chunks.set(key,chunk);
    if(chunks.size>cacheLimit)chunks.delete(chunks.keys().next().value);
    return chunk;
  }
  function displayIndex(id) {
    let index=displayIndices.get(id);
    if(index===undefined){
      const biome=registry.get(keys[id]);
      if(!biome)throw new Error('RWG 返回了未登记的群系：'+id);
      index=biome.index;
      displayIndices.set(id,index);
    }
    return index;
  }
  function checkSignal(signal) {
    if (signal?.aborted) throw new Error("CANCELLED");
  }
  function clearMapCaches() {
    chunks.clear();
    altarSites.clear();
    oreHeights.clear();
    alphaSurface=undefined;
    rasters.clear(); rasterBytes = 0;
  }
  function configure(seed) {
    if (seed !== currentSeed) {
      currentSeed = undefined;
      clearMapCaches();
      engine.configure(seed, profile.noise, ...groups);
      currentSeed = seed;
    }
  }
  return {
    apiVersion: 1,
    async legacyOreHostProbe(q,signal) {
      const blocks=options.spawnProfile?.blocks;
      if (!blocks?.includes('minecraft:stone') || !(options.loadStructureTerrain || engine.structureBlocks)) return null;
      configure(parseSeed(q.seed));
      const terrain=await terrainForSeed(signal);
      if (typeof terrain.structureBlocks!=='function') return null;
      // Share Alpha's cave/surface replay. The chunk cache lives for this point only.
      const block=terrainReader(terrain,blocks);
      return (x,y,z)=>block(x,y,z)==='minecraft:stone';
    },
    legacyOreTerrainSampler(q) {
      if (typeof engine.rawHeight!=='function') return null;
      const seed = parseSeed(q.seed);
      configure(seed);
      return (x,z) => {
        configure(seed);
        // A 26-bit stride separates every Z within the world border.
        const key = x*0x4000000+z;
        if (!oreHeights.has(key)) {
          // Alpha's unblended height includes the surface. Allow three
          // blocks for topsoil without generating a full 16x16 chunk.
          const top = Math.floor(engine.rawHeight(x,z))-3;
          if (!Number.isFinite(top)) throw Error('Invalid RWG height');
          if (oreHeights.size>=oreHeightLimit) oreHeights.clear();
          oreHeights.set(key,top);
        }
        return oreHeights.get(key);
      };
    },
    releaseCaches() {
      clearMapCaches();
      dungeons?.releaseCaches();
      roomScan?.releaseCaches();
    },
    thaumcraftOresEnabled: !!surfaceProfile && thaumcraftOresEnabled(surfaceProfile.thaumcraft),
    async verifyStructurePoint(q,{signal}={}) {
      checkSignal(signal);
      if(q.dimension==='overworld' && q.verifyStructure?.kind==='VANILLA_SPAWNER_DUNGEON') {
        if(options.loadDungeonVerifier) {
          const verifyDungeon=await options.loadDungeonVerifier();
          checkSignal(signal);
          configure(parseSeed(q.seed).toString());
          return verifyDungeon(engine,q);
        }
        if(options.loadStructureTerrain && options.spawnProfile?.blocks && options.dungeonProfile) {
          const {verifyAlphaDungeon}=await import('./dungeon/alpha.js');
          checkSignal(signal);
          configure(parseSeed(q.seed).toString());
          const terrain=await terrainForSeed(signal);
          return verifyAlphaDungeon(engine,terrain,options.spawnProfile,q);
        }
      }
      if(q.dimension!=='overworld' || !(options.loadStructureTerrain || engine.structureBlocks) || !options.spawnProfile?.blocks)return undefined;
      const {kind}=q.verifyStructure, {minX:x,minZ:z,maxX,maxZ}=q.bounds;
      const puzzle=kind==='LOOTGAMES_DUNGEON' && (q.verifyStructure.subtype==='RWG2_STANDARD' ||
        (options.loadStructureTerrain && q.verifyStructure.subtype===''));
      if(!puzzle && !['VILLAGE','ROGUELIKE_DUNGEON','THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR',
        'AE2_METEORITE','TINKERS_SLIME_ISLAND'].includes(kind))return undefined;
      if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||maxX!==x+1||maxZ!==z+1)return null;
      configure(parseSeed(q.seed));
      const block=terrainReader(await terrainForSeed(signal),options.spawnProfile.blocks);
      if(kind==='THAUMCRAFT_AURA_NODE' || kind==='THAUMCRAFT_ELDRITCH_ALTAR')
        return surfaceProfile?verifyThaumcraftSite(q,biomeAt,surfaceProfile,block):undefined;
      if(puzzle || kind==='AE2_METEORITE' || kind==='TINKERS_SLIME_ISLAND')return verifyModTerrain(q,block);
      if(kind==='VILLAGE') {
        const points=await rwgStructures(q,villageViable,{signal,yieldTask,villageRules});
        const village=points.find(p=>p.kind===kind && p.x===x && p.z===z);
        return {basis:'villageTerrain',options:[village?{...village,groundY:villageSurface(block,x,z)}:null]};
      }
      const limits=surfaceProfile?.roguelike;
      if(kind==='ROGUELIKE_DUNGEON' && Number.isInteger(limits?.lowerLimit) && Number.isInteger(limits.upperLimit)
          && limits.lowerLimit>=0 && limits.lowerLimit<=limits.upperLimit && limits.upperLimit<=255)
        return verifyRogueSite(q,biomeAt,surfaceProfile,(x,z,r)=>rogueGround(block,x,z,r),{signal,yieldTask});
      return undefined;
    },
    async predictSpawn(q,{signal}={}) {
      checkSignal(signal);
      if(q.dimension!=='overworld'||!options.spawnProfile)throw new Error('此环境尚未提供出生点预测');
      parseSeed(q.seed);
      return spawn?spawn(q,{signal}):unavailableSpawn();
    },
    async predictStructures(q, { signal } = {}) {
      checkSignal(signal);
      configure(parseSeed(q.seed).toString());
      const dungeonOnly=q.structureGroup==='dungeons';
      const result=dungeonOnly?[]:await rwgStructures(q, villageViable, {signal,yieldTask,villageRules});
      if(surfaceProfile&&!dungeonOnly) {
        const filterAltars=options.loadStructureTerrain || engine.altarSurface;
        result.push(...await surfaceStructures(q,biomeAt,surfaceProfile,{signal,yieldTask,now,altarSupported:filterAltars?altarSupported:undefined}));
      }
      if(options.predictAdditionalStructures&&!dungeonOnly)
        result.push(...await options.predictAdditionalStructures(q,biomeAt,{signal,yieldTask,now}));
      if(!q.excludedKinds?.includes('VANILLA_SPAWNER_DUNGEON')) {
        if(options.loadRoomScan) {
          roomScan??=await options.loadRoomScan({yieldTask,now});
          checkSignal(signal);
          result.push(...await roomScan(q,{signal}));
        } else {
          if(!dungeons && loadCaveEngine) {
            caveLoading??=Promise.resolve().then(loadCaveEngine).catch(error=>{caveLoading=undefined;throw error;});
            const cave=await caveLoading;checkSignal(signal);
            dungeons=createDungeonPredictor(cave,options.dungeonProfile,(x,z)=>cave.rawHeight(x,z),{yieldTask,now});
          }
          if(dungeons) result.push(...await dungeons(q,await dungeonNeighbours(q,signal),{signal}));
        }
      }
      if(options.spawnProfile&&!dungeonOnly&&!q.excludedKinds?.includes('WORLD_SPAWN')){
        const spawn=await this.predictSpawn(q,{signal}),b=q.bounds;
        if(spawn.x>=b.minX&&spawn.x<b.maxX&&spawn.z>=b.minZ&&spawn.z<b.maxZ)result.push(spawn);
      }
      return result;
    },
    async sampleBiomes(q, { signal } = {}) {
      const seed = parseSeed(q.seed).toString();
      // Amidst/Worker quarter-resolution tiles sample the centre of each 4x4 cell.
      const offset = q.step === 4 ? 2 : 0;
      if (q.dimension !== "overworld" || !Number.isSafeInteger(q.x) || !Number.isSafeInteger(q.z)
          || !Number.isInteger(q.step) || q.step < 1 || q.step > 256
          || !Number.isInteger(q.width) || !Number.isInteger(q.height) || q.width < 1 || q.height < 1
          || q.width * q.height > 262144
          || [q.x + offset, q.z + offset, q.x + (q.width - 1) * q.step + offset, q.z + (q.height - 1) * q.step + offset].some(v => Math.abs(v) > 29999983))
        throw new Error("RWG 底图请求超出有效范围");
      checkSignal(signal);
      configure(seed);
      const preview = q.preview === true && typeof engine.previewSamples === 'function';
      const rasterKey = `${q.x}:${q.z}:${q.width}:${q.height}:${q.step}:${preview}`;
      const cached = rasters.get(rasterKey);
      if (cached) {
        rasters.delete(rasterKey); rasters.set(rasterKey,cached);
        // Worker transfers detach the returned buffer; cache owns a separate copy.
        return cached.slice();
      }
      if(!preview&&options.prepareSamples){
        await options.prepareSamples({...q,x:q.x+offset,z:q.z+offset},{signal});
        checkSignal(signal);
      }
      const result = new Uint16Array(q.width * q.height);
      let deadline = now() + 16;
      const sample = preview ? engine.previewSamples : engine.finalSamples;
      if ((preview || q.step > 1) && typeof sample === 'function') {
        // Bounded strips retain cancellation points without interleaving engine state.
        const block=options.compactSampling&&!preview&&q.step>=8?8:0;
        for (let row=0; row<q.height; row+=block||1) {
          for (let col=0; col<q.width; col+=block||32) {
            const width=Math.min(block||32,q.width-col),height=Math.min(block||1,q.height-row);
            const raw=sample(q.x+col*q.step+offset,q.z+row*q.step+offset,width,height,q.step);
            if (raw?.length !== width*height) throw new Error('RWG 返回了不完整的采样');
            for(let i=0;i<raw.length;i++) {
              result[(row+Math.floor(i/width))*q.width+col+i%width]=displayIndex(raw[i]);
            }
            if(now()>=deadline){await yieldTask();checkSignal(signal);deadline=now()+16;}
          }
        }
      } else for (let row = 0; row < q.height; row++) {
        const z = q.z + row * q.step + offset, cz = Math.floor(z / 16);
        const rowInChunk = (z - cz * 16) * 16;
        let previousCx, chunk;
        for (let col = 0; col < q.width; col++) {
          const x = q.x + col * q.step + offset, cx = Math.floor(x / 16);
          if (cx !== previousCx) {
            checkSignal(signal);
            chunk = chunkAt(cx,cz);
            if (!chunk.paletteReady) {
              // Structure-only queries can use raw IDs before their display keys are registered.
              for (const id of chunk.ids) displayIndex(id);
              chunk.paletteReady = true;
            }
            previousCx = cx;
          }
          result[row * q.width + col] = displayIndices.get(chunk.ids[rowInChunk + x - cx * 16]);
          if (now() >= deadline) {
            await yieldTask();
            checkSignal(signal);
            deadline = now() + 16;
          }
        }
      }
      checkSignal(signal);
      if (result.byteLength <= rasterCacheBytes) {
        rasters.set(rasterKey,result.slice());rasterBytes+=result.byteLength;
        while(rasterBytes>rasterCacheBytes) {
          const key=rasters.keys().next().value;
          rasterBytes-=rasters.get(key).byteLength;rasters.delete(key);
        }
      }
      return result;
    },
  };
}
