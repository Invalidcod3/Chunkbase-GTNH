// Packs are installed by the site maintainer, never executed from user uploads.
// A JVM extraction archive cannot pass this browser-pack contract.
import { biomeRegistry, legacyDisplayKeys } from "./catalog.js";
import { BiomeRegistry } from "./biome-registry.js";
import { overworldGenerators, overworldGenerator, supportsOverworldGenerator } from './overworld.js';
const registryUrl = new URL("../packs/registry.json", import.meta.url);

function packAsset(reference, base, extension) {
  const url = new URL(reference, base), root = new URL("./", base);
  if (url.protocol !== root.protocol || url.host !== root.host ||
      !url.pathname.startsWith(root.pathname) || !url.pathname.endsWith(extension) ||
      url.search || url.hash || url.username || url.password)
    throw new Error("Function pack must be installed under the local packs directory");
  return url.href;
}

export function validateRegistry(registry, base = registryUrl) {
  if (registry?.schemaVersion !== 1 || !Array.isArray(registry.packs))
    throw new Error("Invalid function pack registry");
  const seen = new Set();
  return registry.packs.map((pack) => {
    if (
      !pack ||
      typeof pack.id !== "string" ||
      seen.has(pack.id) ||
      pack.browserExecutable !== true ||
      pack.apiVersion !== 1
    )
      throw new Error(
        "Function pack is not browser executable or has a duplicate ID",
      );
    seen.add(pack.id);
    if (pack.overworldGenerators !== undefined && (!Array.isArray(pack.overworldGenerators) || !pack.overworldGenerators.length || pack.overworldGenerators.some(g => !overworldGenerators.includes(g))))
      throw new Error('Invalid overworld generators');
    const url = packAsset(pack.entry, base, ".js");
    if (
      !Array.isArray(pack.dimensions) ||
      !pack.dimensions.every(
        (d) =>
          typeof d.key === "string" && /^[a-z][a-z0-9_]{0,63}$/.test(d.key) &&
          (d.id===undefined||(Number.isInteger(d.id)&&Math.abs(d.id)<=2147483647)) &&
          ['zh','en','noteEn'].every(k=>d[k]===undefined||(typeof d[k]==='string'&&d[k].length>0&&d[k].length<=512)) &&
          (d.uniformBiome===undefined||(typeof d.uniformBiome==='string'&&/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(d.uniformBiome))) &&
          (d.biomePreview===undefined||['direct','progressive'].includes(d.biomePreview)) &&
          (d.biomeKeys===undefined||(Array.isArray(d.biomeKeys)&&d.biomeKeys.every(k=>typeof k==='string'&&/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(k)))) &&
          Array.isArray(d.capabilities) &&
          (d.resourceModes === undefined || (Array.isArray(d.resourceModes) && d.resourceModes.every(m => ['ORES','FLUID'].includes(m)))) &&
          (d.resourceOptions === undefined || (d.resourceOptions && typeof d.resourceOptions==='object' && Object.entries(d.resourceOptions).every(([mode,options])=>['ORES','FLUID'].includes(mode)&&Array.isArray(options)&&options.length<=4096&&options.every(o=>o&&typeof o.id==='string'&&o.id.length>0&&o.id.length<=256&&typeof o.name==='string'&&o.name.length<=256)))) &&
          (d.structureKinds === undefined || (Array.isArray(d.structureKinds) && d.structureKinds.length<=256 && d.structureKinds.every(k=>typeof k==='string' && /^[A-Z0-9_]+$/.test(k)))) &&
          d.capabilities.every((c) =>
            ["biomes", "structures", "resources", "spawn"].includes(c),
          ),
      )
    )
      throw new Error("Invalid function pack capabilities");
    if (pack.parallelInputs === undefined) return { ...pack, url };
    const inputs = pack.parallelInputs;
    return { ...pack, url, parallelInputs: {
      factory: packAsset(inputs?.factory, base, ".js"),
      engine: packAsset(inputs?.engine, base, ".js"),
      profile: packAsset(inputs?.profile, base, ".json"),
    }};
  });
}
export async function readRegistry() {
  const response = await fetch(registryUrl, {signal:AbortSignal.timeout?.(15000)});
  if (!response.ok) throw new Error("Cannot load function pack registry");
  return validateRegistry(await response.json());
}
export function registerPackBiomes(descriptor,registry=biomeRegistry) {
  const entries = descriptor.biomes || [];
  if (!Array.isArray(entries)) throw Error('无效生物群系目录');
  const added = [];
  try {
    for (const b of entries) added.push(registry.register(b));
  } catch (error) {
    // register validates each entry before mutation. Roll back only this pack.
    for (const b of added) {
      registry.entries.delete(b.key);
      for (const a of b.legacy || []) registry.legacy.delete(JSON.stringify([a.environment,a.dimension,a.id]));
    }
    registry.indices.length -= added.length;
    throw error;
  }
  return added;
}

const workerDirectories = new WeakMap();
export function workerDirectory(descriptors) {
  let directory = workerDirectories.get(descriptors);
  if (directory) return directory;
  const packs = descriptors.map(({id,apiVersion,browserExecutable,entry,parallelInputs,overworldGenerators,dimensions,biomes}) =>
    ({id,apiVersion,browserExecutable,entry,parallelInputs,overworldGenerators,biomes,
      dimensions:dimensions.map(({key,capabilities})=>({key,capabilities}))}));
  directory = {packs};
  // Providers share one palette. Even one provider using full records needs all packs' metadata.
  if (descriptors.every(p=>p.workerBiomeFields === 'key-en')) {
    const check = new BiomeRegistry();
    for (const key of Object.values(legacyDisplayKeys)) check.register(biomeRegistry.get(key));
    try {
      const biomeTables = packs.map(p=>registerPackBiomes(p,check).map(b=>[b.key,b.en]));
      for (const p of packs) delete p.biomes;
      directory.biomeTables = biomeTables;
    } catch {
      // Let workers report invalid palettes per pack using the original records.
    }
  }
  workerDirectories.set(descriptors,directory);
  return directory;
}

export async function prepareProviders({descriptors,registry=biomeRegistry,importer=url=>import(url),biomeTables}={}) {
  try{descriptors=await (descriptors??readRegistry());}catch(error){return Object.assign([],{registryError:error});}
  const installed=descriptors.map(descriptor=>({descriptor}));
  // Palette order stays deterministic even when module loading fails.
  for(const [i,p] of installed.entries())try{
    if (biomeTables) registry.registerWorkerBiomes(biomeTables[i]);
    else registerPackBiomes(p.descriptor,registry);
  }catch(error){p.error=error;p.invalidPalette=true;}
  for(const p of installed){
    let pending;
    p.load=()=>pending??=importProvider(p,importer).finally(()=>{pending=undefined;});
  }
  return installed;
}
async function importProvider(p,importer) {
    try{
      const attempt=p.attempts||0;p.attempts=attempt+1;
      const moduleUrl=source=>{
        const url=new URL(source);
        if(attempt)url.searchParams.set('retry',String(attempt));
        return url;
      };
      let provider;
      const inputs=p.descriptor.parallelInputs;
      if(inputs){
        const engineUrl=moduleUrl(inputs.engine);
        const [factory,engine,profile]=await Promise.all([
          importer(moduleUrl(inputs.factory).href),importer(engineUrl.href),readPackProfile(inputs.profile),
        ]);
        provider=factory.createProvider(engine,profile,engineUrl);
      }else{
        ({provider}=await importer(moduleUrl(p.descriptor.url).href));
      }
      if(provider?.apiVersion!==1)throw new Error('Invalid provider API: '+p.descriptor.id);
      for(const action of new Set(p.descriptor.dimensions.flatMap(d=>d.capabilities.map(c=>({biomes:'sampleBiomes',structures:'predictStructures',resources:'predictResources',spawn:'predictSpawn'})[c]))))
        if(typeof provider[action]!=='function')throw new Error('Function pack method missing: '+action);
      p.provider=provider;p.error=null;
    }catch(error){p.error=error;}
}
async function readPackProfile(source) {
  const url=new URL(source),response=await fetch(url);
  if(!response.ok)throw new Error('Cannot load function pack profile: '+url.pathname);
  return response.json();
}
// Release verification and offline profiling explicitly exercise every pack.
export async function loadProviders(options) {
  const installed=await prepareProviders(options);
  await Promise.all(installed.filter(p=>!p.error).map(p=>p.load()));
  return installed;
}
export async function retryProviders(installed) {
  await Promise.all(installed.filter(p=>p.error&&!p.invalidPalette).map(p=>p.load()));
  return installed.filter(p=>p.error).map(p=>({id:p.descriptor.id,error:p.error.message}));
}
function matchingPack(installed, dimension, action, config) {
  const capability = {
    sampleBiomes: "biomes",
    predictStructures: "structures",
    predictResources: "resources",
    predictSpawn: "spawn",
  }[action];
  if(installed.registryError && !(action==='sampleBiomes'&&['end','moon','mars','ceres','enceladus','proteus'].includes(dimension)))throw new Error('函数包目录加载失败：'+installed.registryError.message);
  const generator = overworldGenerator(config);
  const match=installed.find(({ descriptor }) =>
    (dimension !== 'overworld' || supportsOverworldGenerator(descriptor, action, generator)) &&
    descriptor.dimensions.some(
      (d) => d.key === dimension && d.capabilities.includes(capability),
    ),
  );
  if(!match && dimension==='overworld' && generator!=='rwg-alpha' && action!=='predictResources')
    throw new Error('RWG2 Smooth 尚未提供此功能；请检查已安装的函数包');
  return match;
}
function providerOf(pack) {
  if(pack?.error)throw new Error('函数包 '+pack.descriptor.id+' 加载失败：'+pack.error.message);
  return pack?.provider;
}
export function findProvider(installed, dimension, action, config) {
  return providerOf(matchingPack(installed,dimension,action,config));
}
export async function loadProvider(installed, dimension, action, config) {
  const pack=matchingPack(installed,dimension,action,config);
  if(pack && !pack.provider && !pack.error)await pack.load();
  return providerOf(pack);
}
