import test from 'node:test';
import assert from 'node:assert/strict';
import {mapHarness} from './helpers/map-view.mjs';

function fixture(t) {
  const {map,canvas}=mapHarness(t,{width:256,height:192});
  Object.assign(navigator,{deviceMemory:8});
  const copies=[],frames=[];
  let cells=0,backgrounds=0;
  canvas.ownerDocument={createElement(tag){
    assert.equal(tag,'canvas');
    const saved=new EventTarget(),ctx={drawImage:(...args)=>copies.push(args)};
    frames.push(saved);
    return Object.assign(saved,{getContext:()=>ctx});
  }};
  Object.assign(map.ctx,{
    save(){},restore(){},resetTransform(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},strokeRect(){},
    drawImage(source){assert.equal(source,frames.at(-1));},
    fillRect(x,y,w,h){if(w===1&&h===1)cells++;},
  });
  map.drawBiomes=()=>{backgrounds++;};
  map.restorePosition({x:0,z:0,level:16});
  map.markerMode='FLUID';
  map.resourceFilter.minimum=1;
  map.viewportPending=false;
  const field=i=>({id:String(i),color:'#abc123',x:(i%32-16)*128,z:((i>>5)-12)*128,amounts:Array(64).fill(5)});
  map.resources=Array.from({length:512},(_,i)=>field(i));
  return {map,canvas,frames,copies,field,backgrounds:()=>backgrounds,draw(){
    cells=0;map.draw();return cells;
  }};
}

test('a dense fluid overlay appends new fields once and rechecks the filtered prefix and draw order',t=>{
  const {map,canvas,copies,field,draw}=fixture(t);
  assert.equal(draw(),512*64);
  assert.equal(draw(),0);
  assert.deepEqual(copies,[[canvas,0,0]]);
  map.resources.push(field(512),field(513));
  assert.equal(draw(),128);
  map.resources=map.resources.slice();
  assert.equal(draw(),0);
  map.resources[5]=field(5);
  assert.equal(draw(),514*64);
  map.resources.reverse();
  assert.equal(draw(),514*64);
  map.resourceFilter.excludedIds=['5'];
  assert.equal(draw(),513*64);
  map.resourceFilter.excludedIds[0]='6';
  assert.equal(draw(),513*64);
  map.resourceFilter.minimum=3;
  assert.equal(draw(),513*64);
  map.selected=map.resources[0];
  assert.equal(draw(),513*64);
  assert.equal(draw(),0);
  assert.equal(copies.length,8);
});

test('terrain, sample refinement, palette, scale, pan and backing size invalidate a fluid snapshot',t=>{
  const {map,canvas,frames,draw,backgrounds}=fixture(t);
  const tile={data:new Uint16Array(1),preview:true,step:16};
  assert.equal(draw(),512*64);
  for (const change of [
    ()=>map.tiles.set('sample',tile),()=>tile.sampleRevision=1,()=>tile.preview=false,
    ()=>map.tiles.set('sample',{...tile}),()=>map.recolorTiles(),()=>map.smooth=true,
    ()=>map.gpuRenderer={active:true},()=>map.pan(1,0),()=>canvas.width--,
    ()=>map.restorePosition({x:1,z:0,level:17}),()=>map.showBiomes=false,
  ]) {
    const before=backgrounds();
    change();
    assert.equal(draw(),512*64);
    assert.equal(draw(),0);
    assert.equal(backgrounds()-before,Number(map.showBiomes));
  }
  frames[0].dispatchEvent(new Event('contextlost'));
  assert.equal(frames[0].width,0);
  assert.equal(draw(),512*64);
  canvas.dispatchEvent(new Event('contextlost'));
  assert.equal(frames[1].width,0);
});

test('fluid frames respect memory limits and release backing storage on world change and suspend',t=>{
  const {map,canvas,frames,draw}=fixture(t);
  navigator.deviceMemory=4;
  draw();
  navigator.deviceMemory=8;
  canvas.width=canvas.height=2048;
  draw();
  canvas.width=canvas.height=256;
  map.drag={};draw();map.drag=null;
  map.viewportPending=true;draw();map.viewportPending=false;
  map.resourceFilter.minimum=0;draw();map.resourceFilter.minimum=1;
  assert.equal(frames.length,0);
  draw();
  const resources=map.resources;
  map.setWorld('99','overworld');
  assert.equal(frames[0].height,0);
  assert.equal(map.resources.length,0);
  map.resources=resources;
  map.viewportPending=false;
  draw();
  map.setSuspended(true);
  assert.equal(frames[1].height,0);
});
