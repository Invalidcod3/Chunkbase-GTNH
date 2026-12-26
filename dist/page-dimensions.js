import {dimensions as builtInDimensions, registerDimension} from './engine/catalog.js';
import {overworldMetadata} from './engine/overworld.js';

const baseOverworld = builtInDimensions.find(d => d.key === 'overworld');

export function withPackDimensions(dimensions, pack) {
  const next = dimensions.map(d => ({...d}));
  const biomes = pack.biomes || [];
  for (const entry of pack.dimensions) {
    // Overworld capabilities are resolved for the selected generator below.
    if (entry.key === 'overworld') continue;
    const d = registerDimension(entry, next);
    if (entry.capabilities.includes('biomes')) {
      d.map = true;
      d.biomePreview = entry.biomePreview || 'progressive';
      if (biomes.length) {
        const scoped = biomes.filter(b => b.legacy?.some(alias => alias.dimension === d.key));
        d.biomeKeys = (scoped.length ? scoped : biomes).map(b => b.key);
      }
    }
    if (entry.capabilities.includes('structures')) d.structures = true;
    if (entry.capabilities.includes('resources')) {
      d.resources = true;
      if (entry.resourceModes) d.resourceModes = entry.resourceModes;
    }
    if (entry.resourceOptions) d.resourceOptions = entry.resourceOptions;
    if (entry.capabilities.includes('spawn')) d.spawn = true;
    if (entry.structureKinds) d.structureKinds = [...new Set([...(d.structureKinds || []), ...entry.structureKinds])];
    if (entry.note) d.note = String(entry.note);
    if (entry.noteEn) d.noteEn = entry.noteEn;
    if (entry.uniformBiome) d.uniformBiome = entry.uniformBiome;
  }
  return next;
}

export function withOverworldGenerator(dimensions, packs, generator) {
  const overworld = overworldMetadata(baseOverworld, packs, generator);
  return dimensions.map(d => d.key === 'overworld' ? overworld : d);
}
