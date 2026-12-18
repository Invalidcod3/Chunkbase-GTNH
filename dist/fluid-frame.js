import {deviceBudget, deviceHints} from './device-budget.js';
import {drawResources} from './resource-view.js';

// A transparent sprite changes rounding when blended over the biome map.
// Keep the opaque result, before the coordinate grid and origin are added.
function frameKey(view, fields) {
  const {canvas,scale,resourceFilter} = view;
  if (fields.length < 512 || resourceFilter.minimum <= 0 || 16*scale >= 6 ||
      view.drag || view.pinch || (view.viewportPending && !view.frozen) ||
      scale !== view.targetScale || !canvas.ownerDocument) return;
  const budget = deviceBudget(deviceHints());
  if (budget.compactMemory || canvas.width*canvas.height*4 > budget.historyBytes) return;
  const key = [view.x,view.z,scale,view.width,view.height,canvas.width,canvas.height,
    resourceFilter.minimum,view.selected,view.showBiomes];
  if (view.showBiomes) {
    key.push(view.backgroundColor,view.smooth,view.paletteRevision,view.gpuRenderer?.active);
    // Ordering matters where preview levels overlap. A refinement can also
    // update samples in place without replacing the tile.
    for (const tile of view.biomeTiles()) key.push(tile,tile.preview,tile.sampleRevision);
  }
  return key;
}

export class FluidFrame {
  #snapshot;
  clear() {
    if (!this.#snapshot) return;
    this.#snapshot.canvas.width = this.#snapshot.canvas.height = 0;
    this.#snapshot = undefined;
  }

  draw(view) {
    const fields = view.visibleResources(), key = frameKey(view,fields);
    const previous = this.#snapshot, c = view.ctx;
    let start = 0;
    // Resource batches append immutable records. Recheck the actual filtered
    // prefix, including order, even when the collector's array is unchanged.
    if (key && previous && previous.key.length === key.length &&
        key.every((part,i) => part === previous.key[i]) &&
        previous.fields.length <= fields.length && previous.fields.every((d,i) => d === fields[i]) &&
        !previous.ctx.isContextLost?.()) {
      c.save();
      c.resetTransform();
      c.drawImage(previous.canvas,0,0);
      c.restore();
      start = previous.fields.length;
      if (start === fields.length) return;
    } else {
      view.drawBackground(c);
    }
    drawResources(view,c,fields,start);
    if (!key) { this.clear(); return; }

    const canvas = previous?.canvas ?? view.canvas.ownerDocument.createElement('canvas');
    if (!previous) canvas.addEventListener('contextlost',() => {
      if (this.#snapshot?.canvas === canvas) this.clear();
    });
    if (canvas.width !== view.canvas.width) canvas.width = view.canvas.width;
    if (canvas.height !== view.canvas.height) canvas.height = view.canvas.height;
    const ctx = canvas.getContext('2d',{willReadFrequently:c.getContextAttributes?.().willReadFrequently});
    if (!ctx || ctx.isContextLost?.()) { this.clear(); return; }
    ctx.drawImage(view.canvas,0,0);
    this.#snapshot = {canvas,ctx,key,fields};
  }
}
