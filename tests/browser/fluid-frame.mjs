import {FluidFrame} from '/fluid-frame.js';
import {MapViewport} from '/map-viewport.js';
import {drawResources} from '/resource-view.js';
import {createResourceMatcher} from '/engine/resources.js';
import {drawCoordinateGrid} from '/map-grid.js';

// Read both surfaces in software so the browser cannot switch only one of
// them between GPU and CPU rasterization after repeated getImageData calls.
export function checkFluidPixels() {
  const fields=Array.from({length:768},(_,i)=>({
    x:(i%32-16)*128,z:((i>>5)-12)*128,id:String(i%4),
    color:['#79f7cd','#a05f17','#5971df','#edc6d1'][i%4],
    amounts:Array.from({length:64},(_,j)=>(i+17*j)%113),
  }));
  const frame=new FluidFrame();
  const view=Object.assign(new MapViewport({x:0,z:0,level:16,width:256,height:192}),{
    markerMode:'FLUID',resourceFilter:{minimum:1},resources:fields.slice(0,512),
    showBiomes:true,paletteRevision:0,biomeTiles:()=>[],
    visibleResources(){return this.resources.filter(createResourceMatcher(this.resourceFilter));},
    drawBackground(c){
      const g=c.createLinearGradient(0,0,185,71);
      g.addColorStop(0,'#318adc');g.addColorStop(1,this.paletteRevision?'#7ca932':'#ffeff4');
      c.fillStyle=g;c.fillRect(0,0,this.width,this.height);
    },
  });
  function surface(){
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    return {canvas,ctx};
  }
  const reference=surface();
  Object.assign(view,surface());
  function resize(dpr){
    for(const {canvas,ctx} of [view,reference]){
      canvas.width=dpr*view.width;canvas.height=dpr*view.height;
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
  }
  function pixels({ctx,canvas}){
    drawCoordinateGrid(view,ctx);
    return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  }
  function check(label){
    view.drawBackground(reference.ctx);
    drawResources(view,reference.ctx);
    frame.draw(view);
    const expected=pixels(reference),actual=pixels(view);
    const diff=expected.findIndex((v,i)=>v!==actual[i]);
    if(diff!==-1)throw Error('Fluid frame '+label+' changed byte '+diff);
  }
  try {
    resize(1);check('initial');check('repeat');
    view.resources.push(...fields.slice(512));check('append');
    view.selected=fields[399];check('selection');
    view.resourceFilter.minimum=30;check('threshold');
    view.resourceFilter.excludedIds=['1'];check('exclusion');
    view.paletteRevision++;check('palette');
    view.pan(37.375,-46.25);check('pan');
    resize(1.25);check('DPR');check('repeat at fractional DPR');
    view.restorePosition({x:-35,z:56,level:13});check('zoom');check('repeat after zoom');
    view.resourceFilter.minimum=0;check('no threshold');
  } finally { frame.clear(); }
}
