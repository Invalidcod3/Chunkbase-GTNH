import {vegetation, eligible, biomeMetadata} from './data/vegetation-catalog.js';

const dimensions = {overworld:'OVERWORLD', nether:'NETHER', twilight:'TWILIGHT_FOREST', ross128b:'ROSS_128B'};
const generators = {'rwg-alpha':'RWG', 'rwg2-smooth':'RWG2_CONTINENTS', 'rwg2-smooth-291':'RWG2_CONTINENTS'};
const normalize = value => String(value).normalize('NFKC').trim().toLowerCase();
const nameMetadata = new Map();
for (const b of Object.values(biomeMetadata)) {
  const previous = nameMetadata.get(b.name);
  // Same-name BOP / RWG Oasis instances have different Forge tags. Never guess.
  if (previous === undefined) nameMetadata.set(b.name, b);
  else if (previous && [...previous.tags].sort().join() !== [...b.tags].sort().join()) nameMetadata.set(b.name, null);
}
function tagsFor(biome, dimension) {
  if (Array.isArray(biome.tags)) return biome.tags;
  for (const alias of biome.legacy || []) {
    const record = biomeMetadata[alias.id];
    if (alias.dimension === dimension && record?.name === biome.en) return record.tags;
  }
  return nameMetadata.get(biome.en)?.tags;
}
export function vegetationMatches(entry, biome, dimension, generator) {
  const world = dimensions[dimension], mode = generators[generator];
  if (!world || !mode) return false;
  if (dimension === 'overworld' && !eligible[mode].includes(biome.en)) return false;
  const tags = tagsFor(biome, dimension);
  return entry.rules.some(rule => rule.generators.includes(mode) && rule.dimensions.includes(world)
    && !rule.excludeNames?.includes(biome.en)
    && (!rule.names || rule.names.includes(biome.en))
    && (!rule.tags || rule.tags.some(clause => clause.length === 0 || (tags && clause.every(tag =>
      tag.startsWith('!') ? !tags.includes(tag.slice(1)) : tags.includes(tag))))));
}

// Build only when the dimension, generator or registered biome list changes.
export function createBiomeSearch(biomes, dimension, generator) {
  const entries = [
    ...biomes.map(b => ({id:b.key, kind:'biome', zh:b.zh, en:b.en, color:b.color, keys:[b.key], search:normalize([b.zh,b.en,b.key].join(' '))})),
    ...vegetation.map(v => ({id:v.id, kind:'vegetation', zh:v.zhName, en:v.name, mod:v.mod,
      note:v.note, zhNote:v.zhNote, keys:biomes.filter(b=>vegetationMatches(v,b,dimension,generator)).map(b=>b.key),
      search:normalize([v.zhName,v.name,v.id,v.mod].join(' '))})),
  ];
  return {
    search(text, chosen = null) {
      const query = normalize(text), words = query.split(/\s+/);
      const candidates = entries.filter(e => query ? words.every(word=>e.search.includes(word)) : e.keys.length > 0);
      const selection = chosen && entries.find(e=>e.id === chosen.id && e.kind === chosen.kind);
      const keys = new Set(selection ? selection.keys : !query ? biomes.map(b=>b.key) : candidates.flatMap(e=>e.keys));
      return {candidates, keys, selection};
    },
  };
}

export function selectSearchResults(selection, keys, selected) {
  for (const key of keys) if (selection.isSelected(key) !== selected) selection.toggle(key);
}
