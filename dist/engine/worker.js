import {nativeProvider} from './native.js';
import {biomeRegistry} from './catalog.js';
import {prepareProviders, loadProvider, retryProviders, validateRegistry} from './packs.js';
import {validateResources} from './resources.js';
import {gpuCompute} from './gpu-compute.js';
import {createWorkerQueue} from './worker-queue.js';
import {packOreDisplay} from './ore-display.js';

let computeRevision = 0, publishedPaletteVersion;
gpuCompute.onStatus = state => self.postMessage({type:'gpuCompute', revision:computeRevision, state});
let receiveRegistry;
function installRegistry(message) {
  try {
    if (message?.error) throw Error(message.error);
    const directory = message?.workerDirectory;
    const packs = directory?.packs ?? message?.descriptors;
    const descriptors = packs === undefined ? undefined : validateRegistry({schemaVersion:1,packs});
    const biomeTables = directory?.biomeTables;
    if (biomeTables !== undefined && (!Array.isArray(biomeTables) || biomeTables.length !== descriptors?.length))
      throw Error('无效计算线程群系目录');
    return prepareProviders({descriptors,biomeTables});
  } catch (registryError) {
    return Object.assign([],{registryError});
  }
}
let installed = ['page-registry','page-registry-v2'].includes(self.name)
  ? new Promise(resolve=>{receiveRegistry=resolve;}).then(installRegistry)
  : prepareProviders();
// Pack errors remain query errors; a responsive worker can still retry packs.
const ready = () => self.postMessage({type:'ready'});
installed.then(ready, ready);

const terrainProviders = new Set();
function trackTerrain(provider) {
  if (typeof provider?.releaseCaches === 'function') terrainProviders.add(provider);
  return provider;
}
const schedule = createWorkerQueue(execute, reply, async () => {
  for (const provider of terrainProviders) {
    try { await provider.releaseCaches(); }
    catch (error) { console.warn('Terrain cache cleanup failed',error); }
  }
  terrainProviders.clear();
});
self.onmessage = ({data}) => {
  if (data.action === 'initPacks') {
    receiveRegistry?.(data);
    receiveRegistry = undefined;
  } else if (data.action === 'gpuCompute') {
    computeRevision = data.revision;
    gpuCompute.setLevel(data.level ?? (data.enabled === true ? 3 : 0));
  } else schedule(data);
};

async function execute({action, query}, signal) {
  if (action === 'retryPacks') {
    let providers = await installed;
    if (signal.aborted) return;
    if (providers.registryError) {
      installed = Promise.resolve(installRegistry(query));
      providers = await installed;
      if (signal.aborted) return;
    }
    return providers.registryError ? [{id:'registry',error:providers.registryError.message}] : retryProviders(providers);
  }
  if (!['sampleBiomes','predictStructures','predictResources','predictSpawn'].includes(action))
    throw new Error('未知计算请求');
  const providers = await installed;
  if (signal.aborted) return;
  const provider = await loadProvider(providers, query.dimension, action, query.config) || nativeProvider;
  if (signal.aborted) return;
  if (typeof provider[action] !== 'function') throw new Error('函数包未实现所声明的功能');
  if (action !== 'predictResources') trackTerrain(provider);

  let result;
  if (provider === nativeProvider && action === 'sampleBiomes' && query.dimension === 'end') {
    result = await gpuCompute.sampleEnd(query,{signal}) ?? await provider[action](query,{signal});
  } else if (action === 'predictStructures' && query.verifyStructure && provider.verifyStructurePoint) {
    result = await provider.verifyStructurePoint(query,{signal});
    if (result === undefined) result = await provider.predictStructures(query,{signal});
  } else if (provider === nativeProvider && action === 'predictStructures') {
    result = await gpuCompute.structures(query,{signal});
  } else if (action === 'predictResources') {
    let terrainFallback;
    const context = {
      signal,
      getBiomeProvider: () => loadProvider(providers, query.dimension, 'sampleBiomes', query.config).then(trackTerrain).catch(() => null),
      onTerrainFallback: reason => { terrainFallback = reason; },
    };
    if (query.verifyPoint) {
      result = await provider.verifyOrePoint?.(query,context);
      if (result !== undefined && result !== null) {
        if (!Array.isArray(result.options) || !result.options.length || result.options.length > 5)
          throw Error('无效矿脉核查结果');
        for (const marker of result.options) if (marker !== null) validateResources([marker],'ORES');
      }
    }
    if (!query.verifyPoint || result === undefined) {
      const items = validateResources(await provider.predictResources(query,context),query.mode);
      result = query.verifyPoint
        ? items && {basis:'seed',options:[items.find(m=>m.x===query.bounds.minX && m.z===query.bounds.minZ)??null]}
        : query.includeTerrainStatus && items !== null ? {items,terrainFallback} : items;
    }
  } else result = await provider[action](query, {signal});
  if (action === 'predictStructures' && query.includeStructureStatus && query.dimension === 'overworld'
      && provider.thaumcraftOresEnabled && Array.isArray(result))
    result = {items:result,thaumcraftOresEnabled:true};
  return result;
}

function reply({id, epoch, action, query, paletteProtocol, oreDisplayProtocol}, payload) {
  const message = {id, epoch, ...payload};
  const {result} = payload;
  if (action === 'predictResources' && query?.mode === 'ORES' && !query.verifyPoint && oreDisplayProtocol === 1)
    Object.assign(message,packOreDisplay(result));
  if (action === 'sampleBiomes' && result != null) {
    if (paletteProtocol === 1) {
      // Registry indices are append-only. A separate message survives cancellation of this tile.
      message.paletteVersion = biomeRegistry.indices.length;
      if (publishedPaletteVersion !== message.paletteVersion) {
        const keys = biomeRegistry.indices.map(biome => biome.key);
        self.postMessage({type:'biomePalette', version:message.paletteVersion, keys});
        publishedPaletteVersion = message.paletteVersion;
      }
    } else message.palette = biomeRegistry.indices.map(biome => biome.key);
  }
  self.postMessage(message, result?.buffer ? [result.buffer] : []);
}
