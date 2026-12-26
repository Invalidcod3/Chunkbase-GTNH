export const MAP_CENTER_LIMIT = 29_999_000;
export const MIN_ZOOM_LEVEL = -40;
export const MAX_ZOOM_LEVEL = 24;

const worldLimit = 30_000_000;
const baseScale = 0.25;
const scaleAtLevel = level => baseScale * 2 ** (-level / 8);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// The viewport uses CSS pixels. The canvas backing resolution never affects world coordinates.
export class MapViewport {
  constructor({x = 1900, z = 0, level = 0, width = 0, height = 0} = {}) {
    this.width = width;
    this.height = height;
    this.restorePosition({x,z,level});
  }

  restorePosition({x,z,level}) {
    this.setCenter(x,z);
    this.level = clamp(level, MIN_ZOOM_LEVEL, MAX_ZOOM_LEVEL);
    this.scale = this.targetScale = scaleAtLevel(this.level);
    this.zoomAnchor = null;
  }

  setCenter(x,z) {
    this.x = clamp(x, -MAP_CENTER_LIMIT, MAP_CENTER_LIMIT);
    this.z = clamp(z, -MAP_CENTER_LIMIT, MAP_CENTER_LIMIT);
  }

  world(x,y) {
    return {
      x: this.x + (x - this.width / 2) / this.scale,
      z: this.z + (y - this.height / 2) / this.scale,
    };
  }

  screen(x,z) {
    return {
      x: (x - this.x) * this.scale + this.width / 2,
      y: (z - this.z) * this.scale + this.height / 2,
    };
  }

  bounds() {
    const first = this.world(0,0), last = this.world(this.width,this.height);
    return {
      minX: Math.max(-worldLimit, Math.floor(first.x)),
      minZ: Math.max(-worldLimit, Math.floor(first.z)),
      maxX: Math.min(worldLimit, Math.ceil(last.x)),
      maxZ: Math.min(worldLimit, Math.ceil(last.z)),
    };
  }

  step() {
    return 2 ** clamp(Math.floor(Math.log2(1 / this.scale)), 0, 8);
  }

  pan(dx,dz) {
    this.setCenter(this.x + dx, this.z + dz);
    // The next frame must zoom around the point now under the anchor.
    if (this.zoomAnchor) this.zoomAnchor.world = this.world(this.zoomAnchor.x,this.zoomAnchor.y);
  }

  zoom(delta, x = this.width / 2, y = this.height / 2) {
    this.level = clamp(this.level + delta, MIN_ZOOM_LEVEL, MAX_ZOOM_LEVEL);
    this.targetScale = scaleAtLevel(this.level);
    this.zoomAnchor = this.scale === this.targetScale ? null : {x, y, world:this.world(x,y)};
  }

  placeAt(point, x, y) {
    this.setCenter(point.x - (x - this.width / 2) / this.scale, point.z - (y - this.height / 2) / this.scale);
  }

  applyPinch(previous, next) {
    const point = this.world(previous.x, previous.y);
    this.scale = this.targetScale = clamp(this.scale * next.distance / previous.distance,
      scaleAtLevel(MAX_ZOOM_LEVEL), scaleAtLevel(MIN_ZOOM_LEVEL));
    this.level = -8 * Math.log2(this.scale / baseScale);
    this.zoomAnchor = null;
    this.placeAt(point, next.x, next.y);
  }

  advanceZoom(dt) {
    if (this.scale === this.targetScale) return false;
    this.scale += (this.targetScale - this.scale) * (1 - 2 ** -dt);
    // Snap when even the far edge moves less than a quarter of a CSS pixel.
    if (Math.abs(this.targetScale / this.scale - 1) * Math.max(this.width,this.height) < 0.25)
      this.scale = this.targetScale;
    if (this.zoomAnchor) this.placeAt(this.zoomAnchor.world, this.zoomAnchor.x, this.zoomAnchor.y);
    if (this.scale === this.targetScale) this.zoomAnchor = null;
    return true;
  }
}
