import {createRwgProvider} from '../../engine/rwg-provider.js';
import {createRwg2Structures} from '../../engine/rwg2-structures.js';
import {gpuCompute} from '../../engine/gpu-compute.js';
import {createRwg2GpuSampler} from '../../engine/rwg2-gpu-blend.js';

export function createProvider(engine, profile, engineURL = new URL('./selection.js', import.meta.url), loadDungeonVerifier, loadRoomScan) {
  const base = createRwgProvider(engine, {noise:'perlin', groups:{snow:[],cold:[],hot:[],wet:[],small:[]}}, profile.keys, {
    compactSampling: true,
    loadRoomScan,
    loadDungeonVerifier: loadDungeonVerifier ?? (engine.dungeonLakeIsLava
      ? async()=>(await import('../../engine/dungeon/verify.js')).verifyRwg206Dungeon : undefined),
    prepareSamples: createRwg2GpuSampler(engine,gpuCompute),
    villageProfile: profile.villages,
    villageDiscoveryBiome: (x,z)=>engine.previewSamples(x,z,1,1,1)[0],
    surfaceProfile: profile.surface,
    spawnProfile: profile.spawn,
    // RWG2 supports full spawn surfaces on the map engine. Its provider owns seed changes.
    shareSpawnTerrain:true,
    loadSpawnEngine: async()=>{
      const replay=await import(new URL('?spawn',engineURL));
      return {configureSeed:replay.configure,surfaces:replay.surfaces};
    },
    dungeonProfile: profile.structures,
    shareDungeonTerrain:true,
    loadCaveEngine: async()=>{
      const replay=await import(new URL('?dungeons',engineURL));
      return {...replay,configure:seed=>replay.configure(String(seed))};
    },
    predictAdditionalStructures:createRwg2Structures(engine,profile.structures,profile.villages.biomeNamesById),
  });
  return {
    apiVersion: 1,
    releaseCaches: base.releaseCaches,
    thaumcraftOresEnabled: base.thaumcraftOresEnabled,
    verifyStructurePoint: base.verifyStructurePoint,
    sampleBiomes: (query, options) => base.sampleBiomes(query, options),
    async predictSpawn(query,options) {
      return {...await base.predictSpawn(query,options),source:'RWG2'};
    },
    async predictStructures(query, options) {
      // Direct pack callers may omit the generator that the map normally supplies.
      if(!query.config?.overworldGenerator && query.config?.mineshaftFastRandom===undefined)
        query={...query,config:{...query.config,mineshaftFastRandom:true}};
      // The ordinary LootGames subtype is specific to RWG2. Its visibility must
      // not suppress the Alpha marker or alter RWG2 lava/river decoration choices.
      if(query.excludedKinds?.includes('LOOTGAMES_DUNGEON_NORMAL'))query={...query,config:{...query.config,
        modStructures:{...query.config?.modStructures,lootGamesEnabled:false}}};
      const result = query.structureGroup==='seed'?await gpuCompute.structures(query,options):await base.predictStructures(query, options);
      return result.map(point => point.kind==='LOOTGAMES_DUNGEON'&&!point.subtype?{...point,subtype:'RWG2_STANDARD'}
        :point.source === 'RWG' ? {...point, source:'RWG2'}
        :point.kind==='VANILLA_SPAWNER_DUNGEON'?{...point,source:'Minecraft / RWG2',y:Number(point.subtype)}:point);
    },
  };
}
