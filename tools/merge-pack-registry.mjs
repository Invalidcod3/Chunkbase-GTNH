import {validateRegistry} from '../dist/engine/packs.js';

// Runtime attachments can predate a newly bundled generator. Preserve both,
// preferring the current source for a bundled pack with the same stable ID.
export function mergePackRegistries(runtime, bundled) {
  const base = 'https://local.invalid/packs/registry.json';
  validateRegistry(runtime, base);
  validateRegistry(bundled, base);
  const packs = new Map(runtime.packs.map(pack => [pack.id, pack]));
  for (const pack of bundled.packs) packs.set(pack.id, pack);
  return {schemaVersion: 1, packs: [...packs.values()]};
}
