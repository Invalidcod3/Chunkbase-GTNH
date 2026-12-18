import {collectDungeonView, DUNGEON_KIND} from './engine/dungeon-query.js';
import {usesStagedStructureScan} from './engine/overworld.js';
import {collectResourceView} from './engine/resource-query.js';
import {createResourceMatcher} from './engine/resources.js';
import {collectStagedStructureView, collectStructureView} from './engine/structure-query.js';

const markerLimit = 20000;

export function createViewportScan({request, holdRefinement, dungeonConcurrency=()=>1, onBusy, onBatch, onComplete, onError, now = Date.now}) {
  let active, loadedBounds = null;

  function invalidate() {
    active?.abort();
    active = undefined;
    loadedBounds = null;
    onBusy(false);
  }

  async function refresh(query, {frozen, suspended, showStructures, overworldGenerator, step, filtered, resourceFilter}) {
    if (frozen) return;
    invalidate();
    const structures = query.mode === 'STRUCTURE';
    if (suspended || (structures && !showStructures)) return;

    const controller = new AbortController();
    active = controller;
    const {signal} = controller;
    const isCancelled = () => signal.aborted;
    const requestRegion = (action, region, options) => request(action, region, {
      signal: options?.signal ?? signal,
      priority: region.structureGroup === 'seed' ? 0 : 1,
      viewportStructure: action === 'predictStructures',
      viewportResource: action === 'predictResources',
    });
    let nextUpdate = 0;
    function shouldPublish(progress) {
      return progress.scanned === 1 || progress.scanned === progress.total || progress.truncated || now() >= nextUpdate;
    }
    function publish(items, progress) {
      onBatch(items, progress, query.mode);
      // Drawing a dense view can take longer than a frame. Leave time for
      // worker replies between paints, up to 250 ms at the marker limit.
      nextUpdate = now() + Math.max(16, 250 * items.length / markerLimit);
    }
    let landmarks, completedDungeons = [];
    onBusy(true);
    try {
      let result;
      if (!structures) {
        const matches = createResourceMatcher(resourceFilter);
        result = await collectResourceView(requestRegion, {...query, includeTerrainStatus:query.mode === 'ORES'}, {
          centreFirst:true, isCancelled,
          select:items => items.filter(matches),
          onBatch(items,progress) {
            // The collector keeps appending between paints. Keep the shown
            // list, count and hit targets at the same published batch.
            if (shouldPublish(progress)) publish(items.slice(),progress);
          },
        });
      } else {
        const overworld = query.dimension === 'overworld';
        const scanDungeons = overworld && !filtered.has(DUNGEON_KIND);
        const standard = scanDungeons ? {...query, excludedKinds:[...filtered, DUNGEON_KIND]} : query;
        const staged = usesStagedStructureScan(query.dimension, overworldGenerator);
        const near = staged && step < 8;
        const collect = staged ? collectStagedStructureView : collectStructureView;
        result = await collect(requestRegion, standard, {
          signal, isCancelled, concurrency:4, centreFirst:true, limit:markerLimit,
          shouldPublish, onBatch:publish,
          ...(near ? {firstRegionOnly:true, batchSize:1024} : {}),
          ...(staged && !near ? {onQuickComplete:holdRefinement(signal)} : {}),
        });
        if (isCancelled()) return;
        if (scanDungeons && result.items.length === markerLimit) result.truncated = true;
        if (scanDungeons && !result.truncated) {
          landmarks = result.items;
          const dungeons = await collectDungeonView(requestRegion, query, {
            signal, isCancelled, limit:markerLimit - landmarks.length,
            concurrency:overworldGenerator==='rwg2-smooth-291' ? dungeonConcurrency() : 1,
            onBatch(items, progress) {
              completedDungeons = items;
              if (shouldPublish(progress)) publish([...landmarks, ...items], {...progress, phase:'dungeons'});
            },
          });
          result = {items:[...landmarks, ...dungeons.items], truncated:dungeons.truncated};
        }
      }
      if (!isCancelled()) {
        loadedBounds = query.bounds;
        onComplete(result, query.mode);
      }
    } catch (error) {
      if (!isCancelled() && (landmarks || error.message !== 'CANCELLED')) {
        loadedBounds = null;
        // The last completed dungeon batch may not have reached the screen yet.
        onError(error, landmarks && [...landmarks, ...completedDungeons]);
      }
    } finally {
      if (active === controller) {
        active = undefined;
        onBusy(false);
      }
    }
  }
  return {refresh, invalidate, get loadedBounds() { return loadedBounds; }};
}
