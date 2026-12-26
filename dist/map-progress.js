export function renderMapProgress({total = 0, remaining, previews, failed = 0}, {
  startupLoading, preferencesReady, registryFailed, view, language, $,
}) {
  if (preferencesReady && !startupLoading.hidden) {
    // A viewport can have previews even while every tile still needs refinement.
    const hasCoverage = previews > 0 || remaining < total;
    if (!registryFailed && (hasCoverage || !view.showBiomes || view.frozen || view.backgroundColor)) {
      startupLoading.hidden = true;
    } else {
      startupLoading.toggleAttribute('data-failed', registryFailed || failed > 0);
    }
  }
  const quality = $('map-quality');
  quality.hidden = remaining === 0 || (!startupLoading.hidden && !failed);
  if (failed) {
    quality.textContent = language === 'zh' ? `${failed} 块底图加载失败` : `${failed} map tiles failed`;
  } else if (previews) {
    quality.textContent = language === 'zh' ? '地图预览 · 正在精化' : 'Map preview · Refining';
  } else {
    quality.textContent = language === 'zh' ? '底图加载中…' : 'Loading biome map…';
  }
  const markerError = view.markerMode === 'STRUCTURE' && !view.showStructures ? '' : view.markerError;
  $('retry-map').hidden = !registryFailed && failed === 0 && !markerError;
  const message = $('marker-error');
  message.hidden = !markerError;
  message.textContent = markerError || '';
}
