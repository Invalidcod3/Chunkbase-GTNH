import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mapHarness} from './helpers/map-view.mjs';

function iconView(t) {
  const {map}=mapHarness(t,{width:100,height:100});
  map.setWorld('0','overworld');
  map.restorePosition({x:8,z:8,level:-16});
  map.showBiomes=false;
  const drawn=[],rects=[];
  Object.assign(map.ctx,{
    save(){},restore(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
    drawImage:(...args)=>drawn.push(args),
    strokeRect:(...args)=>rects.push(args),
  });
  return {map,drawn,rects};
}

test('the real 20×26 village asset renders at its natural aspect ratio without a candidate frame',async t=>{
  const {map,drawn,rects}=iconView(t);
  const png=await readFile(new URL('../dist/assets/village.png',import.meta.url));
  const image={complete:true,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)};
  map.images.set('VILLAGE',image);
  map.markers=[{kind:'VILLAGE',subtype:'',x:8,z:8,certainty:'POSSIBLE'}];
  map.draw();
  assert.deepEqual(drawn,[[image,40,37,20,26]]);
  assert.deepEqual(rects,[]);
});

test('ore icons preserve their aspect ratio and do not receive an extra gray frame',t=>{
  const {map,drawn,rects}=iconView(t);
  const image={complete:true,naturalWidth:20,naturalHeight:26};
  map.markerMode='ORES';
  map.resourceImages.set('data:image/png;base64,test',image);
  map.resources=[{kind:'ORE_VEIN',id:'test',name:'Ore',icon:'test',x:8,z:8,minY:20,maxY:40,color:'#ffffff'}];
  map.draw();
  assert.deepEqual(drawn,[[image,38,34.4,24,31.2]]);
  assert.deepEqual(rects,[]);
});
