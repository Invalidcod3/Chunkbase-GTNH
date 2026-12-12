// Fixed-cost data keeps UI assertions independent of terrain generation time on CI.
// Use the production factory for the profile capability passed through the worker.
import {createProvider} from './rwg2/factory.js';
import {biomeRegistry} from '../engine/catalog.js';

const profile = await (await fetch(new URL('./rwg2/profile.json', import.meta.url))).json();
profile.surface.thaumcraft.genAmber = new URL(import.meta.url).pathname.endsWith('rwg2-smooth-291.js');
const provider = createProvider({}, profile);
const releaseTerrain = provider.releaseCaches;
let observeResourceTerrain=false;
provider.releaseCaches = async () => {
  releaseTerrain();
  await fetch('/terrain-releases',{method:'POST'});
  if (observeResourceTerrain) self.postMessage({type:'resourceTerrainReleased'});
};
const entrance = {kind:'ROGUELIKE_DUNGEON', subtype:'PLAINS', x:1900, z:0, source:'Roguelike Dungeons', certainty:'POSSIBLE'};
provider.sampleBiomes = async q => {
  if (q.seed === '9223372036854775101') await fetch('/history-samples',{method:'POST'});
  return new Uint16Array(q.width*q.height).fill(['moon','fixture_planet'].includes(q.dimension) ? biomeRegistry.get('fixture:moon').index : 0);
};
provider.predictStructures = q => {
  if (q.structureGroup === 'dungeons') throw Error('Dungeon fixture unavailable');
  const {bounds:b, excludedKinds=[]} = q;
  return q.structureGroup !== 'seed' && !excludedKinds.includes('ROGUELIKE_DUNGEON_PLAINS')
    && entrance.x>=b.minX && entrance.x<b.maxX && entrance.z>=b.minZ && entrance.z<b.maxZ ? [entrance] : [];
};
provider.predictResources = async (query, {getBiomeProvider,onTerrainFallback}) => {
  if (query.seed==='620319') {
    observeResourceTerrain=true;
    if (!await getBiomeProvider()) throw Error('Missing terrain for resource fixture');
  }
  onTerrainFallback('overworld-terrain');
  return [];
};
export {provider};
