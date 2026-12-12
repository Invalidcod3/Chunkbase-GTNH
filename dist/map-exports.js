import {ExportJob, exportBounds} from './export-job.js';
import {csv, resourceCsv, journeyMap, download} from './export.js';
import {biomeByIndex, markerTypeKey} from './engine/catalog.js';
import {biomeExportQuery} from './engine/biome-query.js';
import {collectStructureView} from './engine/structure-query.js';
import {collectResourceView} from './engine/resource-query.js';
import {resourcePoints} from './engine/resources.js';
import {oreTerrainWarning} from './resource-names.js';

const formats = ['csv', 'json', 'journeymap', 'biomes'];
const axes = ['minX', 'minZ', 'maxX', 'maxZ'];

export function bindMapExports({$, view, viewportScan, getWorld, getLanguage, request, toast, save = download}) {
  const job = new ExportJob((active, progress) => {
    for (const format of formats) $('export-' + format).disabled = active;
    $('export-cancel').hidden = !active;
    $('export-progress').hidden = !active;
    if (active) {
      const zh = getLanguage() === 'zh';
      $('export-progress').textContent = progress.total
        ? (zh ? '已扫描批次' : 'Batches scanned') + ' ' + progress.scanned + '/' + progress.total
        : (zh ? '准备导出…' : 'Preparing export…');
    }
  });
  $('export-range-mode').onchange = () => {
    const custom = $('export-range-mode').value === 'custom';
    $('export-coordinates').hidden = !custom;
    if (custom) for (const [key,value] of Object.entries(view.bounds())) $('export-' + key).value = value;
  };
  $('export-cancel').onclick = () => job.cancel();
  $('export-dialog').addEventListener('close', () => job.cancel());

  async function runExport(collect) {
    let controller;
    try {
      const bounds = exportBounds($('export-range-mode').value, axes.map(key => $('export-' + key).value), view.bounds());
      controller = job.begin();
      const {seed, dimension, config, worldRevision} = getWorld();
      const {signal} = controller;
      const isCancelled = () => signal.aborted || worldRevision !== getWorld().worldRevision;
      await collect({seed, dimension, config:structuredClone(config), bounds, signal, isCancelled});
    } catch (error) {
      if (!controller?.signal.aborted && error.message !== 'CANCELLED') toast(error.message);
    } finally {
      if (controller) job.finish(controller);
    }
  }

  function exportMarkers(format) {
    const limit = Number($('export-limit').value), y = Number($('waypoint-y').value);
    if (!Number.isInteger(limit) || limit < 1 || limit > 10000 || !Number.isInteger(y) || y < 0 || y > 255)
      return toast('导出数量或高度无效', 'Export count must be 1–10,000 and height must be 0–255.');

    return runExport(async ({seed, dimension, config, bounds, signal, isCancelled}) => {
      const mode = view.markerMode, resources = mode !== 'STRUCTURE';
      const filter = {...structuredClone(view.resourceFilter), fluidChunks:$('export-fluid-chunks').value};
      const excludedKinds = [...view.filtered];
      const included = marker => !excludedKinds.includes(marker.kind) && !excludedKinds.includes(markerTypeKey(marker));
      const query = {seed, dimension, config, bounds};
      const fetchRegion = (action, region) => request(action, {...region, excludedKinds}, {priority:2, signal});
      const onBatch = (_, progress) => job.progress(progress);
      const result = resources
        ? await collectResourceView(fetchRegion, {...query, mode, includeTerrainStatus:mode === 'ORES'}, {
          limit, isCancelled, onBatch, select:items => resourcePoints(items, filter, bounds),
        })
        : await collectStructureView(fetchRegion, query, {limit, isCancelled, onBatch, select:items => items.filter(included)});
      if (isCancelled()) return;
      const language = getLanguage(), zh = language === 'zh';
      if (resources && !result.available)
        return toast(zh ? '此资源图层尚未接入函数包' : 'No provider is installed for this resource layer');
      const sorted = result.items.filter(included).sort((a,b) => a.z-b.z || a.x-b.x || a.kind.localeCompare(b.kind));
      const markers = sorted.slice(0,limit);
      const warning = result.terrainFallback ? oreTerrainWarning(result.terrainFallback, language) : '';
      if (!markers.length) {
        const empty = zh ? '当前视野及筛选内没有可导出的标记' : 'No markers in the current view and filters';
        return toast([empty,warning].filter(Boolean).join(' '));
      }
      const context = {
        seed, dimension, dimensionId:config.dimensionIds[dimension], bounds, config,
        recordSource:markers.some(m => m.recordSource === 'saved-world') ? 'mixed' : 'prediction',
        markerMode:mode, ...(warning && {terrainFallback:result.terrainFallback, terrainWarning:warning}),
        selectionOrder:'region-scan', ...(resources && {resourceFilter:filter}),
        truncated:result.truncated || sorted.length > limit,
      };
      const name = `amidst-${dimension}-${seed}${resources ? '-' + mode.toLowerCase() : ''}`;
      if (format === 'csv') save(name + '.csv', (resources ? resourceCsv : csv)(markers, context), 'text/csv;charset=utf-8');
      else if (format === 'json') save(name + '.json', JSON.stringify({
        schemaVersion:1, ...context, [resources ? 'resources' : 'structures']:markers,
      }, null, 2));
      else save(name + '.zip', journeyMap(markers, context, y));
      const more = context.truncated ? (zh ? '（达到数量上限）' : ' (limit reached)') : '';
      toast((zh ? '已导出 ' : 'Exported ') + markers.length + more + (warning ? ' ' + warning : ''));
    });
  }
  for (const format of ['csv','json','journeymap']) $('export-' + format).onclick = () => exportMarkers(format);
  $('export-biomes').onclick = () => runExport(async ({seed, dimension, config, bounds:requestedBounds, signal, isCancelled}) => {
    const query = biomeExportQuery(requestedBounds, dimension);
    const {x,z,width,height,step} = query;
    const bounds = {minX:x, minZ:z, maxX:x+(width-1)*step+1, maxZ:z+(height-1)*step+1};
    job.progress({scanned:0,total:1});
    const data = await request('sampleBiomes', {seed, config, ...query}, {priority:2,signal});
    if (isCancelled()) return;
    const zh = getLanguage() === 'zh';
    if (!data) return toast(zh ? '此维度底图尚未接入' : 'Biome map is not available for this dimension');
    const palette = [], local = new Map(), indices = [];
    for (const index of data) {
      const biome = biomeByIndex(index);
      if (!biome) throw Error(zh ? '未注册的生物群系' : 'Unregistered biome');
      if (!local.has(biome.key)) {
        local.set(biome.key, palette.length);
        palette.push(biome.key);
      }
      indices.push(local.get(biome.key));
    }
    save(`amidst-${dimension}-${seed}-biomes.json`, JSON.stringify({
      schemaVersion:2, seed, dimension, source:'prediction', bounds, requestedBounds, x, z, width, height, step, palette, indices,
    }));
    toast(zh ? '已导出生物群系' : 'Biomes exported');
  });
  $('screenshot').onclick = () => {
    const bounds = view.bounds(), loaded = viewportScan.loadedBounds;
    const needsMarkers = view.markerMode !== 'STRUCTURE' || view.showStructures;
    const markersReady = loaded && axes.every(key => loaded[key] === bounds[key]) && $('progress').hidden;
    if (!view.isFullyLoaded() || (needsMarkers && !markersReady))
      return toast(getLanguage() === 'zh' ? '地图或标记仍在计算，请稍后保存' : 'Map tiles or markers are still loading');
    view.draw();
    const {dimension, seed} = getWorld();
    const filename = `amidst-${dimension}-${seed}.png`;
    view.canvas.toBlob(blob => { if (blob) save(filename, blob); }, 'image/png');
  };
  return job;
}
