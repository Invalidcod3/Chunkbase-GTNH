import {MapView} from '../../dist/map.js';

export function mapHarness(t, {resize=true, width=390, height=600, request=async()=>null}={}) {
  const saved=new Map(),rafs=new Map(),transforms=[];let next=0,onResize;
  const install=(k,v)=>{saved.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});};
  install('ResizeObserver',class {constructor(callback){onResize=callback;}observe(){}});
  install('requestAnimationFrame',fn=>{rafs.set(++next,fn);return next;});
  install('cancelAnimationFrame',id=>rafs.delete(id));
  install('devicePixelRatio',3);
  install('navigator',{hardwareConcurrency:8,deviceMemory:4});
  install('matchMedia',()=>({matches:true}));
  const canvas=new EventTarget();Object.assign(canvas,{width:0,height:0,focus(){},setPointerCapture(){},
    getContext:()=>({setTransform:(...args)=>transforms.push(args)}),
    getBoundingClientRect:()=>({left:0,top:0,width,height})});
  const selected=[],viewport=[];
  const map=new MapView(canvas,{request,onMove(){},onSelect:p=>selected.push(p),onViewport:b=>viewport.push(b)});
  if(resize)map.resize();
  const send=(type,id,x,y)=>canvas.dispatchEvent(Object.assign(new Event(type),{pointerId:id,clientX:x,clientY:y}));
  t.after(()=>{clearTimeout(map.viewTimer);for(const [k,d] of saved)d?Object.defineProperty(globalThis,k,d):delete globalThis[k];});
  return {map,canvas,send,selected,rafs,transforms,viewport,notifyResize:()=>onResize()};
}
