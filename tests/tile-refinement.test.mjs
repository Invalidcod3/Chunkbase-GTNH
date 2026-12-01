import test from 'node:test';
import assert from 'node:assert/strict';
import {refineBiomeTile} from '../dist/tile-refinement.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';

test('compact refinement preserves an odd-sized clipped raster and publishes incremental exact blocks',async()=>{
  const q={seed:'0',dimension:'overworld',x:-11,z:19,width:35,height:21,step:32},calls=[],progress=[],regions=[];
  const data=await refineBiomeTile(async(action,p)=>{
    calls.push(p);return Uint16Array.from({length:p.width*p.height},(_,i)=>(p.x+Math.floor(i%p.width)*p.step-p.z-Math.floor(i/p.width)*p.step)&65535);
  },q,{}, {onProgress:(d,region)=>{progress.push(d.slice());regions.push(region);}});
  assert.equal(calls.length,6);assert.ok(calls.every(p=>p.width*p.height<=256));
  assert.equal(progress.length,6);assert.notDeepEqual(progress[0],data);
  assert.deepEqual(regions.at(-1),{x:32,y:16,width:3,height:5});
  assert.deepEqual(data,Uint16Array.from({length:q.width*q.height},(_,i)=>(q.x+i%q.width*q.step-q.z-Math.floor(i/q.width)*q.step)&65535));
});

test('cancellation between compact blocks prevents the rest of the tile from running',async()=>{
  const controller=new AbortController();let calls=0;
  await assert.rejects(refineBiomeTile(async()=>{calls++;return new Uint16Array(256);},
    {x:0,z:0,width:128,height:128,step:32},{signal:controller.signal},{onProgress:()=>controller.abort()}),/CANCELLED/);
  assert.equal(calls,1);
});

test('compact provider sampling preserves row layout and cancellation without changing Alpha sampling',async()=>{
  const make=compactSampling=>{
    const calls=[],engine={configure(){},finalSamples(x,z,w,h,step){calls.push({w,h});return Int32Array.from({length:w*h},(_,i)=>((x+i%w*step)-(z+Math.floor(i/w)*step))&255);}};
    return {calls,provider:createRwgProvider(engine,{groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},Object.fromEntries(Array.from({length:256},(_,i)=>[i,String(i)])),{compactSampling,registry:{get:key=>({index:Number(key)})},yieldTask:async()=>{}})};
  };
  const q={seed:'0',dimension:'overworld',x:-123,z:79,width:21,height:11,step:32},a=make(true),b=make(false);
  assert.deepEqual(await a.provider.sampleBiomes(q),await b.provider.sampleBiomes(q));
  assert.equal(a.calls.length,6);assert.ok(a.calls.every(p=>p.w<=8&&p.h<=8));assert.ok(b.calls.every(p=>p.h===1));
});
