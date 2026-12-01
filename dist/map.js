import { biomeRegistry, markerTypeKey } from "./engine/catalog.js";
import { resourceMatches } from "./engine/resources.js";
import { drawResources, hitResource } from "./resource-view.js";
import { clipBiomeQuery } from "./engine/biome-query.js";
import { drawCoordinateGrid } from "./map-grid.js";
import { GpuBiomeRenderer, gpuPalette } from './gpu-biome-renderer.js';
import {trimMapTiles,releaseTileImage} from './map-memory.js';
import {nextAllocatedWork} from './compute-allocation.js';
import {canvasSize,deviceHints} from './device-budget.js';
import {BiomeSelection} from './biome-selection.js';
import {addDirtyRegion,expandBiomePreview,refineBiomeTile} from './tile-refinement.js';
function structureImage(images, marker) {
  return images.get(`${marker.kind}:${marker.subtype}`) || images.get(marker.subtype) || images.get(marker.kind);
}

export class MapView {
  constructor(canvas, { request, previewPolicy, refinementPolicy, onMove, onSelect, onContextMenu, onViewport, onViewportChange, onError, onMapProgress, onGpuStatus, onFreezeChange }) {
    Object.assign(this, {
      canvas,
      request,
      previewPolicy,
      refinementPolicy,
      onMove,
      onSelect,
      onContextMenu,
      onViewport,
      onViewportChange,
      onError,
      onMapProgress,
      onGpuStatus,
      onFreezeChange,
    });
    this.ctx = canvas.getContext("2d");
    this.paletteRevision=0;
    this.biomeSelection=new BiomeSelection();
    this.gpuMode='off';
    this.x = 1900;
    this.z = 0;
    this.level = 0;
    this.scale = 0.25;
    this.targetScale = 0.25;
    this.tiles = new Map();
    this.pending = new Set();
    this.tileControllers = new Map();
    this.failedTiles = new Map();
    this.markers = [];
    this.resources = [];
    this.resourceImages = new Map();
    this.markerMode = "STRUCTURE";
    this.resourceFilter = {text:"",minimum:0};
    this.images = new Map();
    this.generation = 0;
    this.active = true;
    this.frozen = false;
    this.seed = "0";
    this.dimension = "end";
    this.showBiomes = true;
    this.progressive = true;
    this.showStructures = true;
    this.grid = false;
    this.inertia = true;
    this.smooth = false;
    this.velocity = { x: 0, z: 0 };
    this.pointers = new Map();
    this.filtered = new Set(['THAUMCRAFT_AURA_NODE','THAUMCRAFT_ELDRITCH_ALTAR','VANILLA_SPAWNER_DUNGEON']);
    this.width = 0;
    this.height = 0;
    this.lastFrame = 0;
    // ResizeObserver runs after animation callbacks, immediately before paint.
    // Clearing the backing canvas here would expose an empty frame. Resize in
    // the next drawing callback instead, immediately before repainting it.
    new ResizeObserver(() => { this.resizePending = true; this.dirty = true; }).observe(canvas);
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoom(e.deltaY > 0 ? 1 : -1, e.offsetX, e.offsetY);
      },
      { passive: false },
    );
    canvas.addEventListener("pointerdown", (e) => {
      if (this.suspended || this.pointers.size >= 2 || e.button > 0 || (e.pointerType === 'mouse' && e.ctrlKey)) return;
      canvas.focus();
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.drag = {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      };
      this.velocity = { x: 0, z: 0 };
      if (this.pointers.size === 2) {
        this.pinch = this.pinchState();this.drag.moved=true;this.zoomAnchor=null;
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect(),
        sx = e.clientX - rect.left,
        sy = e.clientY - rect.top;
      if (this.pointers.has(e.pointerId)) {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.pointers.size === 2) {
          const p = this.pinchState();
          if (this.pinch) {
            const anchor = this.world(
              this.pinch.x - rect.left,
              this.pinch.y - rect.top,
            );
            this.scale = Math.min(
              8,
              Math.max(
                0.03125,
                (this.scale * p.distance) / this.pinch.distance,
              ),
            );
            this.targetScale = this.scale;
            this.level = -8 * Math.log2(this.scale / 0.25);
            this.x = anchor.x - (p.x - rect.left - this.width / 2) / this.scale;
            this.z = anchor.z - (p.y - rect.top - this.height / 2) / this.scale;
          }
          this.pinch = p;
          this.drag.moved = true;
        } else if (this.drag) {
          const dx = e.clientX - this.drag.x,
            dz = e.clientY - this.drag.y;
          this.x -= dx / this.scale;
          this.z -= dz / this.scale;
          this.velocity = { x: -dx / this.scale, z: -dz / this.scale };
          this.drag.x = e.clientX;
          this.drag.y = e.clientY;
          if (
            Math.hypot(
              e.clientX - this.drag.startX,
              e.clientY - this.drag.startY,
            ) > 4
          )
            this.drag.moved = true;
        }
        this.changed();
      }
      const point = this.world(sx, sy);
      this.onMove(point, this.biomeAt(point.x, point.z));
    });
    const release = (e,cancelled=false) => {
      if(!this.pointers.has(e.pointerId))return;
      const click = !cancelled && this.drag && !this.drag.moved && this.pointers.size === 1;
      this.pointers.delete(e.pointerId);
      this.pinch = null;
      if(this.pointers.size) {
        // Continue from the remaining finger, never the released finger's
        // pre-pinch origin. A multi-touch gesture must not become a tap.
        const p=this.pointers.values().next().value;
        this.drag={x:p.x,y:p.y,startX:p.x,startY:p.y,moved:true};
        this.velocity={x:0,z:0};
      }
      if (!this.pointers.size) {
        this.drag = null;
        if (cancelled||!this.inertia) this.velocity = { x: 0, z: 0 };
        if (click) {
          const rect = canvas.getBoundingClientRect(),
            p = this.world(e.clientX - rect.left, e.clientY - rect.top);
          this.select(p);
        }
      }
    };
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", e=>release(e,true));
    canvas.addEventListener("lostpointercapture", e=>release(e,true));
    canvas.addEventListener('contextlost',()=>{this.contextLost=true;});
    canvas.addEventListener('contextrestored',()=>{this.contextLost=false;this.resize();});
    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (this.drag) this.drag.moved = true;
      this.velocity = {x:0, z:0};
      this.onContextMenu?.(e.clientX, e.clientY);
    });
    canvas.addEventListener("keydown", (e) => {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        this.onContextMenu?.(rect.left + rect.width/2, rect.top + rect.height/2);
        return;
      }
      if (
        [
          "+",
          "=",
          "-",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Home",
        ].includes(e.key)
      ) {
        e.preventDefault();
        if (e.key === "+" || e.key === "=") this.zoom(-1);
        else if (e.key === "-") this.zoom(1);
        else if (e.key === "Home") this.goto(0, 0);
        else {
          const step = 100 / this.scale;
          this.x +=
            e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
          this.z +=
            e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
          this.changed();
        }
      }
    });
    this.frameId=requestAnimationFrame((t) => this.frame(t));
  }
  pinchState() {
    const [a, b] = this.pointers.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const changed=rect.width!==this.width||rect.height!==this.height;
    this.width = rect.width;
    this.height = rect.height;
    if(!this.suspended) {
      const size=canvasSize(rect.width,rect.height,globalThis.devicePixelRatio,deviceHints());
      if(this.canvas.width!==size.width)this.canvas.width=size.width;
      if(this.canvas.height!==size.height)this.canvas.height=size.height;
      this.ctx.setTransform(size.scaleX,0,0,size.scaleY,0,0);
    }
    if(changed)this.changed();else this.dirty=true;
  }
  setSuspended(suspended) {
    if(!!this.suspended===!!suspended)return;
    this.suspended=!!suspended;
    this.velocity={x:0,z:0};this.drag=null;this.pinch=null;this.zoomAnchor=null;
    this.pointers.clear();this.lastFrame=0;
    if(this.suspended) {
      cancelAnimationFrame(this.frameId);clearTimeout(this.viewTimer);
      // Keep exact samples and warm CPU engine caches, release display storage.
      for(const tile of this.tiles.values())this.releaseTile(tile);
      this.resumeGpu=!!this.gpuRenderer?.active;
      if(this.resumeGpu)this.gpuRenderer.setMode('off');
      this.canvas.width=this.canvas.height=1;
    } else {
      this.resize();
      if(this.viewportPending)this.scheduleViewport();
      if(this.resumeGpu&&this.gpuMode!=='off')this.setGpuMode(this.gpuMode);
      this.frameId=requestAnimationFrame(t=>this.frame(t));
    }
  }
  world(x, y) {
    return {
      x: this.x + (x - this.width / 2) / this.scale,
      z: this.z + (y - this.height / 2) / this.scale,
    };
  }
  screen(x, z) {
    return {
      x: (x - this.x) * this.scale + this.width / 2,
      y: (z - this.z) * this.scale + this.height / 2,
    };
  }
  bounds() {
    const a = this.world(0, 0),
      b = this.world(this.width, this.height);
    return {
      minX: Math.max(-30000000, Math.floor(a.x)),
      minZ: Math.max(-30000000, Math.floor(a.z)),
      maxX: Math.min(30000000, Math.ceil(b.x)),
      maxZ: Math.min(30000000, Math.ceil(b.z)),
    };
  }
  zoom(delta, x = this.width / 2, y = this.height / 2) {
    this.level = Math.min(24, Math.max(-40, this.level + delta));
    this.targetScale = 0.25 * 2 ** (-this.level / 8);
    this.zoomAnchor = { x, y, world: this.world(x, y) };
    this.velocity = { x: 0, z: 0 };
    this.changed();
  }
  goto(x, z) {
    this.x = x;
    this.z = z;
    this.zoomAnchor = null;
    this.velocity = { x: 0, z: 0 };
    this.changed();
  }
  setWorld(seed, dimension, {preserveBiomes = false} = {}) {
    const retain = preserveBiomes && seed === this.seed && dimension === this.dimension;
    this.seed = seed;
    this.dimension = dimension;
    this.generation++;
    this.cancelTiles();
    if (!retain) {for(const tile of this.tiles.values())this.releaseTile(tile);this.tiles.clear();this.recolorTiles();}
    this.pending.clear();
    this.failedTiles.clear();
    this.markers = [];
    this.resources = [];
    this.selected = null;
    this.setFrozen(false);
    this.changed();
  }
  setFrozen(frozen) {
    if (!!this.frozen === !!frozen) return;
    this.frozen = !!frozen;
    // Retain sample precedence as well as data: zooming must not reveal a
    // different overlapping cached tile merely because the target step changed.
    this.frozenStep = this.frozen ? this.step() : null;
    if (this.frozen) {
      this.cancelTiles();
      clearTimeout(this.viewTimer);
      this.viewportPending = true;
      this.onMapProgress?.({remaining:0, previews:0});
    }
    this.onFreezeChange?.(this.frozen);
    if (!this.frozen) this.changed();
    this.dirty = true;
  }
  changed() {
    this.x = Math.max(-29999000, Math.min(29999000, this.x));
    this.z = Math.max(-29999000, Math.min(29999000, this.z));
    this.dirty = true;
    this.onViewportChange?.();
    this.viewportPending=true;
    this.scheduleViewport();
  }
  scheduleViewport() {
    clearTimeout(this.viewTimer);
    if(!this.suspended&&!this.frozen)this.viewTimer = setTimeout(() => {this.viewportPending=false;this.onViewport(this.bounds());}, 140);
  }
  step() {
    return 2 ** Math.max(0, Math.min(8, Math.floor(Math.log2(1 / this.scale))));
  }
  biomeAt(x, z) {
    // Match the topmost visible sample, including retained tiles while zooming.
    for (const t of this.biomeTiles().reverse()) {
      if (!t.data) continue;
      const size=128*t.step;
      const q=t.query || {x:t.tx*size,z:t.tz*size,width:128,height:128};
      const sampleStep=q.step || t.step;
      const col=Math.floor((x-q.x)/sampleStep),row=Math.floor((z-q.z)/sampleStep);
      if(col>=0 && row>=0 && col<q.width && row<q.height)return t.data[row*q.width+col];
    }
    return undefined;
  }
  biomeTiles() {
    const current=this.frozen ? this.frozenStep : this.step();
    // Completed target tiles win. Until then, coarse previews cannot cover
    // finer cached samples from another zoom level, even when they arrive later.
    return [...this.tiles.values()].filter(t=>t.image||t.data).sort((a,b)=>
      Number(a.step===current && !a.preview)-Number(b.step===current && !b.preview)
      || (b.query?.step || b.step)-(a.query?.step || a.step)
      || Number(a.step===current)-Number(b.step===current));
  }
  drawBiomes(c) {
    const tiles=this.biomeTiles();
    if(this.gpuRenderer?.active){
      try{
        if(this.gpuPaletteRevision!==(this.paletteRevision||0)){
          this.gpuRenderer.setPalette(this.tilePalette().bytes);this.gpuPaletteRevision=this.paletteRevision||0;
        }
        const surface=this.gpuRenderer.render(tiles,this);
        if(surface){c.drawImage(surface,0,0,this.width,this.height);return;}
      }catch{this.gpuRenderer.release();this.gpuRenderer.status('failed');}
    }
    for(const t of tiles) {
      const p=this.screen(t.tx*128*t.step,t.tz*128*t.step),s=128*t.step*this.scale;
      if(p.x>=this.width || p.y>=this.height || p.x+s<=0 || p.y+s<=0)continue;
      c.drawImage(this.prepareTileImage(t),p.x,p.y,s,s);
    }
  }
  setGpuMode(mode){
    if(this.suspended)this.resumeGpu=mode!=='off';
    this.gpuRenderer||=new GpuBiomeRenderer({onStatus:status=>{
      this.gpuState=status;this.gpuPaletteRevision=-1;this.dirty=true;this.onGpuStatus?.(status);
    }});
    this.gpuRenderer.setMode(this.suspended?'off':mode);this.gpuMode=mode;this.dirty=true;
  }
  tilePalette(){
    const revision=this.paletteRevision||0;
    if(this.palette?.revision!==revision){
      const bytes=gpuPalette(biomeRegistry.indices,this.biomeSelection);
      this.palette={revision,bytes,colors:new Uint32Array(bytes.buffer)};
    }
    return this.palette;
  }
  prepareTileImage(tile){
    if(!tile.data||!tile.query)return tile.image;
    if(!tile.image){tile.image=document.createElement('canvas');tile.image.width=tile.image.height=128*tile.step/tile.query.step;tile.imageVersion=undefined;}
    const q=tile.query,revision=this.paletteRevision||0;
    const regions=tile.imageVersion===revision?tile.imageDirty:[{x:0,y:0,width:q.width,height:q.height}];
    if(!regions?.length)return tile.image;
    const c=tile.image.getContext('2d'),{colors}=this.tilePalette();
    const left=(q.x-tile.tx*128*tile.step)/q.step,top=(q.z-tile.tz*128*tile.step)/q.step;
    for(const {x,y,width,height} of regions){
      const pixels=c.createImageData(width,height);
      const rgba=new Uint32Array(pixels.data.buffer,pixels.data.byteOffset,width*height);
      for(let row=0;row<height;row++){
        let src=(y+row)*q.width+x,dst=row*width;
        for(let col=0;col<width;col++)rgba[dst++]=colors[tile.data[src++]];
      }
      c.putImageData(pixels,left+x,top+y);
    }
    tile.imageDirty=undefined;tile.imageVersion=revision;return tile.image;
  }
  isFullyLoaded() {
    if (!this.showBiomes) return true;
    const step = this.step(),
      size = 128 * step,
      bounds = this.bounds();
    for (
      let z = Math.floor(bounds.minZ / size);
      z <= Math.floor((bounds.maxZ - 1) / size);
      z++
    ) {
      for (
        let x = Math.floor(bounds.minX / size);
        x <= Math.floor((bounds.maxX - 1) / size);
        x++
      ) {
        const tile=this.tiles.get(`${step}:${x}:${z}`);
        if (!tile || tile.preview) return false;
      }
    }
    return true;
  }
  retryFailedTiles() {
    this.failedTiles.clear();this.dirty=true;
  }
  recolorTiles(){
    this.paletteRevision=(this.paletteRevision||0)+1;
    this.dirty=true;
  }
  releaseTile(tile){this.gpuRenderer?.deleteTexture?.(tile);releaseTileImage(tile);}
  trimTiles(visible,bounds){
    this.memoryStats=trimMapTiles(this.tiles,{visible,bounds,gpu:!!this.gpuRenderer?.active,
      ...deviceHints(),release:tile=>this.releaseTile(tile)});
  }
  ensureTiles() {
    if(this.suspended||this.frozen)return;
    if (!this.showBiomes || !this.width) {this.cancelTiles();this.onMapProgress?.({remaining:0,previews:0});return;}
    const step = this.step(),
      size = 128 * step,
      b = this.bounds(),
      generation = this.generation;
    const todo = [];
    const visible=new Set();
    for(let z=Math.floor(b.minZ/size);z<=Math.floor((b.maxZ-1)/size);z++)
      for(let x=Math.floor(b.minX/size);x<=Math.floor((b.maxX-1)/size);x++)visible.add(`${step}:${x}:${z}`);
    this.cancelTiles(visible);
    for(const key of this.failedTiles.keys())if(!visible.has(key))this.failedTiles.delete(key);
    // Touch the working set, so recent viewports are retained when revisited.
    for(const key of visible){const tile=this.tiles.get(key);if(tile){this.tiles.delete(key);this.tiles.set(key,tile);}}
    this.trimTiles(visible,b);
    let remaining=0,previews=0,failed=0;
    for (
      let tz = Math.floor(b.minZ / size);
      tz <= Math.floor((b.maxZ - 1) / size);
      tz++
    )
      for (
        let tx = Math.floor(b.minX / size);
        tx <= Math.floor((b.maxX - 1) / size);
        tx++
      ) {
        const key = `${step}:${tx}:${tz}`;
        const tile = this.tiles.get(key);
        if (!tile || tile.preview) remaining++;
        if (tile?.preview) previews++;
        const failure = this.failedTiles.get(key);
        if(failure?.attempts>=3)failed++;
        if (
          (!tile || tile.preview) &&
          !this.pending.has(key) &&
          (!failure ||
            (failure.attempts < 3 && Date.now() >= failure.retryAfter))
        )
          todo.push({ tx, tz, key, workClass:tile?.preview?'refine':'coverage',preview:this.progressive && this.previewPolicy?.(this.dimension,step)!==false && !tile && !failure && step<256 });
      }
    this.onMapProgress?.({total:visible.size,remaining,previews,failed});
    todo.sort(
      (a, b) =>
        Number(b.preview)-Number(a.preview) ||
        Math.hypot(a.tx * size - this.x, a.tz * size - this.z) -
        Math.hypot(b.tx * size - this.x, b.tz * size - this.z),
    );
    const selected=[],running=[...this.tileControllers.values()];
    const slots=Math.max(0,(this.tileConcurrency??4)-this.pending.size);
    while(todo.length&&selected.length<slots){
      const index=nextAllocatedWork(todo,running,this.allocationWorkers??1,this.allocation??0);
      const [job]=todo.splice(index,1);selected.push(job);running.push(job);
    }
    for (const { tx, tz, key, preview, workClass } of selected) {
      this.pending.add(key);
      const controller=new AbortController();
      controller.workClass=workClass;
      this.tileControllers.set(key,controller);
      const factor=preview ? Math.min(2,256/step) : 1, sampleSize=128/factor;
      const clipped = clipBiomeQuery({
        seed: this.seed,
        dimension: this.dimension,
        x: tx * size,
        z: tz * size,
        width: sampleSize,
        height: sampleSize,
        step:step*factor,
        ...(preview ? {preview:true} : {}),
      });
      const bounded=!preview&&this.refinementPolicy?.(this.dimension,step);
      const options={signal:controller.signal,priority:bounded?2:0,workClass:bounded?'refine':workClass};
      const previous=this.tiles.get(key);
      const target=bounded&&clipped&&previous?.data?expandBiomePreview(previous,clipped.query):undefined;
      let partial=target && target===previous?.data ? previous : null;
      const sample=clipped?(bounded?refineBiomeTile(this.request,clipped.query,options,{
        target,size:32,smallBlocks:()=>this.viewportPending||this.drag||this.pinch,
        onProgress:(data,region)=>{
          if(!target||generation!==this.generation||controller.signal.aborted)return;
          if(!partial){
            this.releaseTile(previous);
            partial={data,tx,tz,step,query:clipped.query,preview:true};
            this.tiles.set(key,partial);
          }
          if(partial.image)addDirtyRegion(partial.imageDirty??=[],region);
          this.gpuRenderer?.markDirty(partial,region);
          this.dirty=true;
        }
      }):this.request("sampleBiomes",clipped.query,options)):Promise.resolve(null);
      sample
        .then((data) => {
          if (generation !== this.generation || controller.signal.aborted) return;
          if(partial && data){
            partial.preview=false;
          } else {
            const tile={data,tx,tz,step,query:clipped?.query,preview:!!preview && (data!==null || !clipped)};
            if(!this.suspended&&!this.gpuRenderer?.active)this.prepareTileImage(tile);
            const old=this.tiles.get(key);if(old)this.releaseTile(old);
            this.tiles.set(key,tile);
          }
          this.failedTiles.delete(key);
          this.trimTiles(visible,b);
          this.dirty = true;
        })
        .catch((error) => {
          if (generation === this.generation && !controller.signal.aborted) {
            if (error.message === "CANCELLED") return;
            const attempts = (this.failedTiles.get(key)?.attempts || 0) + 1;
            const delay = 250 * 2 ** attempts;
            this.failedTiles.set(key, {
              attempts,
              retryAfter: Date.now() + delay,
            });
            if (attempts < 3)
              setTimeout(() => {
                if (generation === this.generation) this.dirty = true;
              }, delay);
            this.onError?.(error);
          }
        })
        .finally(() => {
          if (generation === this.generation && this.tileControllers.get(key)===controller) {
            this.tileControllers.delete(key);
            this.pending.delete(key);
            this.dirty = true;
          }
        });
    }
  }
  cancelTiles(keep=new Set()) {
    this.tileControllers??=new Map();
    for(const [key,controller] of this.tileControllers)if(!keep.has(key)){
      controller.abort();this.tileControllers.delete(key);this.pending.delete(key);
    }
  }
  visibleMarkers() {
    return this.markers.filter((m) => !this.filtered.has(m.kind) && !this.filtered.has(markerTypeKey(m)));
  }
  visibleResources() {
    return this.resources.filter(d=>resourceMatches(d,this.resourceFilter));
  }
  contextMarkerAt(point) {
    if (this.markerMode === 'ORES') return hitResource(this, point);
    if (this.markerMode !== 'STRUCTURE' || !this.showStructures) return null;
    const cursor = this.screen(point.x, point.z);
    // Draw order decides which icon is on top where markers overlap.
    return this.visibleMarkers().reverse().find(marker => {
      const p = this.screen(marker.x, marker.z);
      if (p.x < -20 || p.y < -20 || p.x > this.width+20 || p.y > this.height+20) return false;
      const image = structureImage(this.images, marker);
      const loaded = image?.complete && image.naturalWidth;
      const width = loaded ? image.naturalWidth : 10, height = loaded ? image.naturalHeight : 10;
      const left = Math.round(p.x) - (width >> 1), top = Math.round(p.y) - (height >> 1);
      return cursor.x >= left && cursor.x < left+width && cursor.y >= top && cursor.y < top+height;
    }) ?? null;
  }
  select(point) {
    if(this.markerMode !== "STRUCTURE") {
      this.selected=hitResource(this,point);this.dirty=true;this.onSelect(this.selected,point);return;
    }
    let nearest = null,
      distance = 50 / this.scale;
    if (this.showStructures && this.markerMode === "STRUCTURE")
      for (const m of this.visibleMarkers()) {
        const d = Math.hypot(m.x - point.x, m.z - point.z);
        if (d < distance) {
          distance = d;
          nearest = m;
        }
      }
    this.selected = nearest;
    this.dirty = true;
    this.onSelect(nearest, point);
  }
  frame(time) {
    if(this.suspended)return;
    if(this.resizePending){this.resizePending=false;this.resize();}
    const dt = Math.min(3, (time - this.lastFrame) / 16.667 || 1);
    this.lastFrame = time;
    if (this.scale !== this.targetScale) {
      this.scale += (this.targetScale - this.scale) * (1 - 2 ** -dt);
      // step() uses floor(log2(1/scale)). Finish on the exact zoom boundary from either direction.
      if (Math.abs(this.scale - this.targetScale) <= 1e-7) this.scale = this.targetScale;
      if (this.zoomAnchor) {
        const a = this.zoomAnchor;
        this.x = a.world.x - (a.x - this.width / 2) / this.scale;
        this.z = a.world.z - (a.y - this.height / 2) / this.scale;
      }
      this.changed();
    }
    if (
      !this.drag &&
      Math.hypot(this.velocity.x, this.velocity.z) * this.scale > 0.1
    ) {
      this.x += this.velocity.x * dt;
      this.z += this.velocity.z * dt;
      this.velocity.x *= 0.95 ** dt;
      this.velocity.z *= 0.95 ** dt;
      this.changed();
    }
    if (this.dirty && !this.contextLost) {
      this.dirty = false;
      this.ensureTiles();
      this.draw();
    }
    this.frameId=requestAnimationFrame((t) => this.frame(t));
  }
  draw() {
    const c = this.ctx;
    c.fillStyle = (this.showBiomes && this.backgroundColor) || "#17131f";
    c.fillRect(0, 0, this.width, this.height);
    c.imageSmoothingEnabled = this.smooth;
    if (this.showBiomes) this.drawBiomes(c);
    if(this.markerMode !== "STRUCTURE") drawResources(this,c);
    if(this.grid) drawCoordinateGrid(this,c);
    const origin = this.screen(0, 0);
    c.strokeStyle = "#ffffff60";
    c.beginPath();
    c.moveTo(origin.x - 5, origin.y);
    c.lineTo(origin.x + 5, origin.y);
    c.moveTo(origin.x, origin.y - 5);
    c.lineTo(origin.x, origin.y + 5);
    c.stroke();
    if (this.showStructures && this.markerMode === "STRUCTURE") {
      const markers=this.visibleMarkers(), ordinaryCount=markers.length;
      if(this.verificationMarkers?.length)markers.push(...this.verificationMarkers);
      for (let i=0;i<markers.length;i++) {
        const m=markers[i];
        const p = this.screen(m.x, m.z);
        if (
          p.x < -20 ||
          p.y < -20 ||
          p.x > this.width + 20 ||
          p.y > this.height + 20
        )
          continue;
        const image = structureImage(this.images, m);
        c.imageSmoothingEnabled = false;
        if (image?.complete && image.naturalWidth)
          c.drawImage(image, Math.round(p.x) - (image.naturalWidth >> 1), Math.round(p.y) - (image.naturalHeight >> 1), image.naturalWidth, image.naturalHeight);
        else {
          c.fillStyle = m.color || "#d6cfb1";
          c.strokeStyle = "#171717";
          c.lineWidth = 2;
          c.fillRect(p.x - 5, p.y - 5, 10, 10);
          c.strokeRect(p.x - 5, p.y - 5, 10, 10);
        }
        if (i>=ordinaryCount) {
          const w=image?.naturalWidth || 10,h=image?.naturalHeight || 10;
          c.strokeStyle='#53acff';
          c.lineWidth=2;
          c.strokeRect(Math.round(p.x)-(w>>1)-2,Math.round(p.y)-(h>>1)-2,w+4,h+4);
        }
        if (this.selected === m) {
          c.strokeStyle = "#f4d968";
          c.lineWidth = 2;
          c.strokeRect(p.x - 12, p.y - 12, 24, 24);
        }
      }
    }
    const ideal = 200 / this.scale,
      power = 10 ** Math.floor(Math.log10(ideal));
    let unit = power;
    for (const n of [1, 2, 5]) if (n * power <= ideal) unit = n * power;
    document.querySelector("#scale").style.width = `${unit * this.scale}px`;
    document.querySelector("#scale-label").textContent =
      `${unit.toLocaleString()} blocks`;
  }
}
