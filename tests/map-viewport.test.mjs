import test from 'node:test';
import assert from 'node:assert/strict';
import {MapViewport} from '../dist/map-viewport.js';

test('zooming back from either direction restores the exact sample grid and bounds', () => {
  const map = new MapViewport({width:390,height:600});
  const bounds = map.bounds(), initialStep = map.step();
  for (const delta of [-1,1,1,-1]) {
    map.zoom(delta);
    for (let i = 0; i < 40; i++) map.advanceZoom(1);
    assert.equal(map.scale,map.targetScale);
    if (map.level === 0) {
      assert.equal(map.step(),initialStep);
      assert.deepEqual(map.bounds(),bounds);
    }
  }
});

test('fractional screen positions round trip and visible bounds clip at each world edge', () => {
  const map = new MapViewport({x:29_999_000,z:-29_999_000,level:24,width:201,height:101});
  assert.deepEqual(map.bounds(),{minX:29_995_784,minZ:-30_000_000,maxX:30_000_000,maxZ:-29_997_384});
  map.pan(-60_000_000,60_000_000);
  assert.deepEqual(map.bounds(),{minX:-30_000_000,minZ:29_997_384,maxX:-29_995_784,maxZ:30_000_000});
  map.restorePosition({x:-817.25,z:319.75,level:-5.125});
  const point = map.world(1.25,100.5);
  const pixel = map.screen(point.x,point.z);
  assert.ok(Math.abs(pixel.x-1.25)<1e-10 && Math.abs(pixel.y-100.5)<1e-10);
});

test('pinch follows the moving midpoint and its fractional zoom can be restored over an unfinished animation', () => {
  const map = new MapViewport({width:200,height:100});
  const first = {x:55,y:42,distance:97}, next = {x:63,y:39,distance:132};
  const point = map.world(first.x,first.y);
  map.applyPinch(first,next);
  assert.equal(map.scale,.25*132/97);
  assert.ok(!Number.isInteger(map.level));
  const pinned = map.screen(point.x,point.z);
  assert.ok(Math.abs(pinned.x-next.x)<1e-10 && Math.abs(pinned.y-next.y)<1e-10);
  const saved = {x:map.x,z:map.z,level:map.level}, bounds = map.bounds();
  map.zoom(4,0,0);
  map.advanceZoom(1);
  map.restorePosition(saved);
  assert.equal(map.advanceZoom(1),false);
  assert.deepEqual(map.bounds(),bounds);
});
