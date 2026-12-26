import {includeSavedSpawn, matchingSavedSpawn} from './saved-spawn.js';

export async function requestMapData(action, query, options = {}, {
  config, view, savedSpawn, workerClient, regionWorldRevision, structureRegions, resourceRegions,
}) {
  const {signal} = options;
  if (signal?.aborted) throw Error('CANCELLED');
  // Structure visibility changes the structure predictor's work, but never the ore or fluid registry.
  const q = {config, excludedKinds:action === 'predictResources' ? [] : [...view.filtered], ...query};
  if (action === 'predictSpawn') {
    const recorded = matchingSavedSpawn(savedSpawn, q);
    if (recorded) return recorded;
  }
  const compute = (region=q) => workerClient.request(action, region, options);
  if (action === 'retryPacks') return compute().finally(() => {
    structureRegions.clear();
    resourceRegions.clear();
    view.verification?.reset();
  });
  if (action === 'predictResources' && options.viewportResource)
    return resourceRegions.predict(regionWorldRevision, q, signal, compute);

  let result;
  if (action === 'predictStructures' && options.viewportStructure) {
    q.includeStructureStatus = true;
    result = await structureRegions.predict(regionWorldRevision, q, signal, compute);
    if (signal?.aborted) throw Error('CANCELLED');
    view.thaumcraftOresEnabled = result?.thaumcraftOresEnabled === true;
    if (view.thaumcraftOresEnabled) result = result.items;
  } else result = await compute();
  return action === 'predictStructures' && Array.isArray(result) ? includeSavedSpawn(result, savedSpawn, q) : result;
}
