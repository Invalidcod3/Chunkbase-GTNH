const generatorCapabilities = new Map([
  ['rwg2-smooth-291', {boundedBiomeRefinement: true, stagedStructureScan: true, vegetation: 'RWG2_CONTINENTS'}],
  ['rwg2-smooth',     {boundedBiomeRefinement: true, stagedStructureScan: true, vegetation: 'RWG2_CONTINENTS'}],
  ['rwg-alpha',       {boundedBiomeRefinement: false, stagedStructureScan: false, vegetation: 'RWG'}],
]);
export const overworldGenerators = [...generatorCapabilities.keys()];
export const defaultOverworldGenerator = 'rwg2-smooth-291';
export const oreGenerators = ['gt-2.9','gt-2.8.4'];

export function vegetationGenerator(generator) {
  return generatorCapabilities.get(generator)?.vegetation;
}

export function oreGenerator(config) {
  // Only pre-selector configurations need the old inference. The UI stores an
  // explicit choice so a subsequent terrain change never switches ore versions.
  if (!config || !Object.hasOwn(config,'oreGenerator'))
    return config?.overworldGenerator==='rwg-alpha' ? 'gt-2.8.4' : 'gt-2.9';
  if (!oreGenerators.includes(config.oreGenerator)) throw new Error('无效的矿脉生成算法');
  return config.oreGenerator;
}

export function overworldGenerator(config) {
  const value = config && Object.hasOwn(config, 'overworldGenerator') ? config.overworldGenerator : defaultOverworldGenerator;
  if (!overworldGenerators.includes(value)) throw new Error('无效的世界生成模式');
  return value;
}

export function usesBoundedBiomeRefinement(dimension, generator, step) {
  return dimension === 'overworld' && generatorCapabilities.get(generator)?.boundedBiomeRefinement === true && step >= 8;
}

export function usesStagedStructureScan(dimension, generator) {
  return dimension === 'overworld' && generatorCapabilities.get(generator)?.stagedStructureScan === true;
}

// All three calibrated GTNH environments enable Hodgepodge fastRandom.
// Unversioned native requests retain the original java.util.Random reference.
export function usesMineshaftFastRandom(config) {
  return config?.mineshaftFastRandom ?? generatorCapabilities.has(config?.overworldGenerator);
}

export function supportsOreTerrain(dimension, config) {
  if (oreGenerator(config)==='gt-2.8.4')
    return dimension==='overworld' && overworldGenerator(config)==='rwg-alpha';
  return dimension === 'nether' || dimension === 'twilight'
    || (dimension === 'overworld' && overworldGenerator(config) === 'rwg2-smooth-291');
}

// Older packages predate generator selection and contain RWG-Alpha only.
// Resource placement has its own provider and is shared across generators.
export function supportsOverworldGenerator(descriptor, action, generator) {
  if (action === 'predictResources') return true;
  return (descriptor.overworldGenerators ?? ['rwg-alpha']).includes(generator);
}

export function overworldMetadata(base, packs, generator) {
  const result = {...base};
  for (const pack of packs) for (const entry of pack.dimensions) {
    if (entry.key !== 'overworld') continue;
    if (entry.capabilities.includes('resources')) {
      result.resources = true;
      if (entry.resourceModes) result.resourceModes = entry.resourceModes;
      if (entry.resourceOptions) result.resourceOptions = entry.resourceOptions;
    }
    if (!supportsOverworldGenerator(pack, 'sampleBiomes', generator)) continue;
    if (entry.capabilities.includes('biomes')) {
      result.map = true;
      result.biomePreview = entry.biomePreview || 'progressive';
      result.biomeKeys = entry.biomeKeys ?? (pack.biomes || []).map(b => b.key);
    }
    if (entry.capabilities.includes('structures')) result.structures = true;
    if (entry.capabilities.includes('spawn')) result.spawn = true;
    for (const key of ['note', 'noteEn', 'structureKinds']) if (entry[key]) result[key] = entry[key];
  }
  return result;
}
