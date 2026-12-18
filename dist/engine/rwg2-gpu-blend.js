// Optional exact RWG2 convolution offload. CPU owns raw biome/noise sampling,
// centre dominance, final selection and terrain. No approximate biome IDs.
export const rwg2BlendShader=`
@group(0) @binding(0) var<storage,read> params:array<u32>;
@group(0) @binding(1) var<storage,read> input:array<u32>;
@group(0) @binding(2) var<storage,read_write> output:array<u32>;
fn jam(value:u32,shift:u32)->u32 {
  if(shift==0u){return value;}
  if(shift>=32u){return select(0u,1u,value!=0u);}
  return (value>>shift)|select(0u,1u,(value&((1u<<shift)-1u))!=0u);
}
// Correctly rounded binary32 addition for the positive normal weights only.
// Integer operations prevent WGSL float reassociation, fusion or rounding modes
// from changing a biome decision. Zero is the accumulator's initial value.
fn addPositive(a:u32,b:u32)->u32 {
  if(a==0u){return b;} if(b==0u){return a;}
  let hi=max(a,b);let lo=min(a,b);
  var exponent=hi>>23u;
  var sum=((hi&0x7fffffu)|0x800000u)<<3u;
  sum+=jam(((lo&0x7fffffu)|0x800000u)<<3u,exponent-(lo>>23u));
  if((sum&0x8000000u)!=0u){sum=jam(sum,1u);exponent+=1u;}
  var mantissa=sum>>3u;let rest=sum&7u;
  if(rest>4u||(rest==4u&&(mantissa&1u)!=0u)){mantissa+=1u;}
  if(mantissa==0x1000000u){mantissa>>=1u;exponent+=1u;}
  return (exponent<<23u)|(mantissa&0x7fffffu);
}
@compute @workgroup_size(64)
fn rwg2_blend(@builtin(global_invocation_id) gid:vec3<u32>){
  let index=gid.x;if(index>=params[0]){return;}
  let offset=params[1u+index*2u];let biome=params[2u+index*2u];var sum=0u;
  for(var i=0u;i<289u;i+=1u){if(input[offset+i]==biome){sum=addPositive(sum,input[i]);}}
  output[index]=sum;
}`;

export function rwg2BlendPlan(packet) {
  if(!packet?.length)return null;
  const jobs=packet[0],count=packet[1];
  if(!Number.isInteger(jobs)||jobs<1||jobs>8192||!Number.isInteger(count)||count<jobs||count>jobs*256
    ||packet.length!==291+jobs*292+count)throw new Error('Invalid RWG2 GPU packet');
  const input=new Uint32Array(289+jobs*289),params=new Uint32Array(1+count*2);
  params[0]=count;input.set(packet.slice(2,291));
  // Only finite positive normal field values, bounded far from overflow.
  if(input.subarray(0,289).some(b=>b<0x00800000||b>=0x3f800000))throw new Error('Invalid RWG2 GPU field');
  const records=[];let at=291,out=0;
  for(let j=0;j<jobs;j++) {
    at+=2;const n=packet[at++];if(!Number.isInteger(n)||n<1||n>256)throw new Error('Invalid RWG2 GPU ids');
    const ids=Array.from(packet.slice(at,at+n));at+=n;
    if(ids.some((id,i)=>!Number.isInteger(id)||id<0||id>255||i&&id<=ids[i-1]))throw new Error('Invalid RWG2 GPU ids');
    const samples=packet.slice(at,at+289);at+=289;
    if(samples.length!==289||Array.from(samples).some(id=>!ids.includes(id)))throw new Error('Invalid RWG2 GPU samples');
    const offset=289+j*289;input.set(samples,offset);records.push({ids,offset});
    for(const id of ids){params[1+out*2]=offset;params[2+out*2]=id;out++;}
  }
  if(out!==count||at!==packet.length)throw new Error('Incomplete RWG2 GPU packet');
  return {kernel:'rwg2_blend',shader:rwg2BlendShader,count,params,input,usesInput:true,
    validate:value=>value>0&&value<0x3f8147ae,
    reference(){
      const field=new Float32Array(input.buffer,0,289),result=new Float32Array(count);let at=0;
      for(const {ids,offset} of records){
        const sums=new Float32Array(256);
        for(let i=0;i<289;i++)sums[input[offset+i]]+=field[i];
        for(const id of ids)result[at++]=sums[id];
      }
      return new Uint32Array(result.buffer);
    }};
}

// At most one measured trial per GPU configuration when this device is slower.
// This prevents repeated upload/readback stalls on small interactive requests.
export function createRwg2GpuSampler(engine,gpu,{now=()=>performance.now()}={}) {
  let revision=-1,disabled=false,smallPackets=0,calibrated=false;
  const stats={state:'idle',trials:0,accepted:0};
  const check=signal=>{if(signal?.aborted)throw new Error('CANCELLED');};
  const prepare=async(q,{signal}={})=>{
    check(signal);
    if(revision!==gpu.generation){
      revision=gpu.generation;
      disabled=false;
      smallPackets=0;
      calibrated=false;
      stats.state='idle';
    }
    if(gpu.level!==4||disabled||q.preview||q.step<8||q.step>32||q.step%8||q.width*q.height<128||q.width*q.height>256)return;
    if(!['ready','active'].includes(gpu.state)){void gpu.ready();return;}
    try {
      const plan=rwg2BlendPlan(engine.prepareGpuBlend(q.x,q.z,q.width,q.height,q.step));
      if(!plan||plan.count<gpu.minSamples){
        engine.cancelGpuBlend();if(++smallPackets>=3){disabled=true;stats.state='small-batches';}return;
      }
      let reference,cpuMs;
      if(!calibrated){
        // Warm both implementations before choosing; compare to the native CPU
        // convolution, not a JavaScript loop or shader compilation time.
        engine.referenceGpuBlend();cpuMs=Infinity;
        for(let i=0;i<3;i++){
          const start=now();reference=Uint32Array.from(engine.referenceGpuBlend());cpuMs=Math.min(cpuMs,now()-start);
        }
        plan.reference=()=>reference;
        const warm=await gpu.run(plan,{signal});check(signal);
        if(warm===null||warm.length!==reference.length||warm.some((v,i)=>v!==reference[i])){
          engine.cancelGpuBlend();disabled=true;stats.state='fallback';return;
        }
      }
      const dispatchStart=now(),result=await gpu.run(plan,{signal}),gpuMs=now()-dispatchStart;
      check(signal);stats.trials++;Object.assign(stats,{weights:plan.count,gpuMs});
      if(cpuMs!==undefined)stats.cpuMs=cpuMs;
      if(revision!==gpu.generation){engine.cancelGpuBlend();return;}
      if(result===null||(reference&&(result.length!==reference.length||result.some((v,i)=>v!==reference[i])))){
        engine.cancelGpuBlend();disabled=true;stats.state='fallback';return;
      }
      if(!engine.acceptGpuBlend(Int32Array.from(result)))throw new Error('Stale RWG2 GPU packet');
      stats.accepted++;stats.state='active';calibrated=true;
      // CPU reference timing is conservative: it omits packet construction too.
      if(cpuMs!==undefined&&gpuMs>=cpuMs*.9){disabled=true;stats.state='cpu-faster';}
    } catch {
      engine.cancelGpuBlend();check(signal);disabled=true;stats.state='fallback';
    }
  };
  prepare.stats=stats;return prepare;
}
