import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../dist/packs/rwg2/selection.js';
import {rwg2BlendPlan,createRwg2GpuSampler} from '../dist/engine/rwg2-gpu-blend.js';

const queries=[
  ['-863592958400900545',0,0,32],['-863592958400900545',-2048,-2048,16],
  ['-863592958400900545',4096,-4096,8],['-47',-12288,0,32],
  ['0',0,0,32],['9007199254740993',4096,-4096,16],
  ['-9223372036854775808',-30000000,29999488,32],['9223372036854775807',29999488,-30000000,8],
];
test('RWG2 prepared convolution packets match native float bits and preserve final pixels across seeds and offsets',()=>{
  let packets=0,weights=0;
  for(const [seed,x,z,step] of queries)for(const offset of [0,3]){
    const args=[x+offset,z+offset,16,16,step];engine.configure(seed);
    const expected=[...engine.finalSamples(...args)];engine.configure(seed);
    const packet=engine.prepareGpuBlend(...args),plan=rwg2BlendPlan(packet);
    if(plan){
      const native=Uint32Array.from(engine.referenceGpuBlend());
      assert.deepEqual(plan.reference(),native,`${seed}/${x}/${z}/${step}/${offset}`);
      assert.ok(engine.acceptGpuBlend(Int32Array.from(native)));packets++;weights+=plan.count;
    }
    assert.deepEqual([...engine.finalSamples(...args)],expected);
  }
  assert.ok(packets>=8);assert.ok(weights>1000);
});

function packet(){engine.configure('-863592958400900545');return engine.prepareGpuBlend(0,0,16,16,32);}
test('RWG2 rejects stale and invalid GPU cache writes without changing maps',()=>{
  const p=packet(),plan=rwg2BlendPlan(p);assert.ok(plan);
  const bits=Int32Array.from(plan.reference());engine.configure('0');
  assert.equal(engine.acceptGpuBlend(bits),false);
  packet();bits[0]=0x7fc00000;assert.equal(engine.acceptGpuBlend(bits),false);
  packet();assert.equal(engine.acceptGpuBlend(new Int32Array(1)),false);
  assert.throws(()=>rwg2BlendPlan(p.slice(1)),/Invalid/);
  const corrupt=Int32Array.from(p);corrupt[2]=0x7f800000;
  assert.throws(()=>rwg2BlendPlan(corrupt),/field/);
});

function mock({mismatch=false,slow=false}={}){
  let t=0,calls=0;
  const gpu={level:4,generation:1,state:'ready',minSamples:1,ready:async()=>true,
    async run(plan){calls++;t+=slow?10:.001;const values=plan.reference().slice();if(mismatch)values[0]^=1;return values;}};
  const native={...engine,referenceGpuBlend(){t+=1;return engine.referenceGpuBlend();}};
  const prepare=createRwg2GpuSampler(native,gpu,{now:()=>t});
  return {gpu,prepare,get calls(){return calls;}};
}
const q={seed:'-863592958400900545',x:0,z:0,width:16,height:16,step:32};
test('RWG2 GPU offload falls back on mismatch, CPU-faster device, cancellation and preference changes',async()=>{
  for(const options of [{mismatch:true},{slow:true},{}]){
    const h=mock(options);engine.configure(q.seed);const expected=[...engine.finalSamples(0,0,16,16,32)];engine.configure(q.seed);
    await h.prepare(q);assert.deepEqual([...engine.finalSamples(0,0,16,16,32)],expected);
    assert.equal(h.prepare.stats.state,options.mismatch?'fallback':options.slow?'cpu-faster':'active');
    const calls=h.calls;engine.configure(q.seed);await h.prepare(q);
    assert.equal(h.calls,options.mismatch||options.slow?calls:calls+1);
    h.gpu.level=0;h.gpu.generation++;engine.configure(q.seed);await h.prepare(q);assert.equal(h.calls,options.mismatch||options.slow?calls:calls+1);
    await assert.rejects(h.prepare(q,{signal:AbortSignal.abort()}),/CANCELLED/);
  }
});

test('cancellation while GPU is pending discards the packet and preserves the CPU fallback',async()=>{
  const controller=new AbortController(),h=mock();
  h.gpu.run=async plan=>{controller.abort();return plan.reference();};
  engine.configure(q.seed);await assert.rejects(h.prepare(q,{signal:controller.signal}),/CANCELLED/);
  assert.equal(engine.referenceGpuBlend().length,0);
});
