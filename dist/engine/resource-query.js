import { queryRegions } from './query-regions.js';

// Align internal boundaries to both ore chunks and 128-block fluid fields.
// Each request stays far below the provider's area and scanned-cell limits.
export async function collectResourceView(request, query, {
  limit = 20000, select = values => values, onBatch = () => {},
  isCancelled = () => false, centreFirst = false,
} = {}) {
  const b = query.bounds, {count,batches} = queryRegions(b,1024,centreFirst);
  if (!Number.isInteger(limit) || limit < 1) throw new Error('Invalid resource limit');
  const check = () => { if (isCancelled()) throw new Error('CANCELLED'); };
  const items = [], seen = new Set();
  let scanned = 0, terrainFallback;
  for (const bounds of batches) {
    check();
    const batch = await request('predictResources', {...query, bounds});
    const withStatus = query.includeTerrainStatus && batch !== null && !Array.isArray(batch);
    const values = withStatus ? batch.items : batch;
    check();
    if (withStatus && batch.terrainFallback) terrainFallback = batch.terrainFallback;
    if (values === null) return {items:[], available:false, truncated:false};
    // Edge queries may return an ore centre just outside the requested view.
    const visible = values.filter(d => d.amounts
      ? d.x < b.maxX && d.x+128 > b.minX && d.z < b.maxZ && d.z+128 > b.minZ
      : d.x >= b.minX && d.x < b.maxX && d.z >= b.minZ && d.z < b.maxZ);
    let overflow = false;
    for (const item of select(visible)) {
      const key = `${item.kind}:${item.x}:${item.z}`;
      if (seen.has(key)) continue;
      if (items.length === limit) { overflow = true; break; }
      seen.add(key); items.push(item);
    }
    scanned++;
    const truncated = overflow || (items.length === limit && scanned < count);
    onBatch(items, {scanned, total:count, truncated, ...(terrainFallback && {terrainFallback})});
    check();
    if (truncated) return {items, available:true, truncated:true, ...(terrainFallback && {terrainFallback})};
  }
  return {items, available:true, truncated:false, ...(terrainFallback && {terrainFallback})};
}
