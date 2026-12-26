// Real WebGPU probe in an isolated headless Chromium profile. Never attaches to
// the user's browser. The loopback server exposes only dist and a blank harness.
import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createLocalServer} from '../dist/start-local.mjs';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),work=path.join(root,'.test-work/rwg2-performance');
await mkdir(work,{recursive:true});
const profile=await mkdtemp(path.join(work,'gpu-browser-'));
const server=await createLocalServer(path.join(root,'dist'));
const original=server.listeners('request')[0];server.removeAllListeners('request');
server.on('request',(req,res)=>{if(req.url==='/gpu-probe'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>RWG2 GPU verification</title>');}else original(req,res);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=`http://127.0.0.1:${server.address().port}/gpu-probe`;
const browser=spawn(process.env.RWG_TEST_CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
  '--headless=new','--no-first-run','--no-default-browser-check','--enable-unsafe-webgpu',
  '--remote-debugging-port=0',`--user-data-dir=${profile}`,url,
],{windowsHide:true,stdio:'ignore'});
let socket,id=0;const pending=new Map();
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const rpc=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const request=++id;pending.set(request,{resolve,reject});socket.send(JSON.stringify({id:request,method,params,...(sessionId?{sessionId}:{})}));
});
try {
  let endpoint;
  for(let i=0;i<150;i++){
    try{const [port,pathname]=(await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).trim().split(/\r?\n/);endpoint=`ws://127.0.0.1:${port}${pathname}`;break;}catch{await sleep(100);}
  }
  if(!endpoint)throw new Error('Headless test browser did not start');
  socket=new WebSocket(endpoint);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  socket.onmessage=event=>{const m=JSON.parse(event.data),p=pending.get(m.id);if(p){pending.delete(m.id);if(m.error)p.reject(new Error(JSON.stringify(m.error)));else p.resolve(m.result);}};
  const {targetInfos}=await rpc('Target.getTargets');const target=targetInfos.find(t=>t.type==='page'&&t.url===url);if(!target)throw new Error('Missing test target');
  const {sessionId}=await rpc('Target.attachToTarget',{targetId:target.targetId,flatten:true});
  // The target can exist before its navigation has committed. Absolute module
  // URLs and a loaded document keep the probe independent of that startup race.
  for(let i=0;i<100;i++){
    const state=await rpc('Runtime.evaluate',{expression:'location.href+"|"+document.readyState',returnByValue:true},sessionId);
    if(state.result.value===url+'|complete')break;
    await sleep(50);
  }
  const response=await rpc('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
    const {GpuCompute}=await import('/engine/gpu-compute.js');
    const {rwg2BlendPlan,createRwg2GpuSampler}=await import('/engine/rwg2-gpu-blend.js');
    const engine=await import('/packs/rwg2/selection.js');
    const states=[],gpu=new GpuCompute({onStatus:state=>states.push(state)});gpu.setLevel(4);
    const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'}),info=adapter?.info;
    if(!await gpu.ready())return {available:false,states};
    const rows=[],smallBatches=[];let pixels=0,weights=0;
    const cases=[['-863592958400900545',0,0,32],['-863592958400900545',-2048,-2048,16],['-863592958400900545',4096,-4096,8],['-47',-12288,0,32],['0',0,0,32],['9007199254740993',4096,-4096,16],['-9223372036854775808',-30000000,29999488,32],['9223372036854775807',29999488,-30000000,8]];
    for(const [seed,x,z,step] of cases)for(const offset of [0,3]){
      const args=[x+offset,z+offset,16,16,step];engine.configure(seed);
      const expected=Array.from(engine.finalSamples(...args));engine.configure(seed);
      const packet=engine.prepareGpuBlend(...args),plan=rwg2BlendPlan(packet);if(!plan)continue;
      const native=Uint32Array.from(engine.referenceGpuBlend());
      if(plan.reference().some((v,i)=>v!==native[i]))throw Error('JS/native convolution mismatch');
      if(!gpu.pipelines.rwg2_blend){
        const module=gpu.device.createShaderModule({code:plan.shader});
        const messages=await module.getCompilationInfo();if(messages.messages.some(m=>m.type==='error'))throw Error(JSON.stringify(messages.messages));
        gpu.pipelines.rwg2_blend=await gpu.device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:plan.kernel}});
      }
      const start=performance.now(),result=await gpu.dispatch(plan),ms=performance.now()-start;
      if(result.length!==native.length||result.some((v,i)=>v!==native[i]))throw Error('GPU/native convolution mismatch '+seed+'/'+x+'/'+z);
      if(!engine.acceptGpuBlend(Int32Array.from(result)))throw Error('GPU packet rejected');
      const actual=Array.from(engine.finalSamples(...args));if(actual.some((v,i)=>v!==expected[i]))throw Error('GPU changed final map');
      rows.push({seed,x:x+offset,z:z+offset,step,weights:result.length,gpuMs:ms});pixels+=actual.length;weights+=result.length;
    }
    // Normal/subnormal-boundary magnitudes and ties, with strict native-like
    // Float32Array rounding as an independent reference for the integer adder.
    const synthetic=[256,1024];
    for(let i=0;i<289;i++)synthetic.push(i%4===0?0x00800001:i%4===1?0x3a000001:i%4===2?0x30000001:0x3a000000);
    for(let j=0;j<256;j++){synthetic.push(j,0,4,0,1,2,3);for(let i=0;i<289;i++)synthetic.push(((i*13+j*7)^(i>>2))&3);}
    const syntheticPlan=rwg2BlendPlan(Int32Array.from(synthetic)),syntheticValues=await gpu.dispatch(syntheticPlan);
    if(syntheticValues.some((v,i)=>v!==syntheticPlan.reference()[i]))throw Error('GPU rounding stress mismatch');
    // Alternate the two warmed paths on the same immutable input. Include GPU
    // upload/readback and the native typed-array copy used by the sampler.
    for(const width of [8,16]){
      engine.configure('-863592958400900545');
      const plan=rwg2BlendPlan(engine.prepareGpuBlend(0,0,width,16,32));
      if(!plan||plan.count<gpu.minSamples)throw Error('Missing eligible small-batch fixture');
      const expected=Uint32Array.from(engine.referenceGpuBlend());
      const cpu=()=>Uint32Array.from(engine.referenceGpuBlend());
      const dispatch=()=>gpu.run(plan);
      plan.reference=()=>expected;
      await dispatch();cpu();
      const times={cpu:[],gpu:[]};
      for(let i=0;i<7;i++)for(const name of i%2?['gpu','cpu']:['cpu','gpu']){
        const start=performance.now(),values=name==='cpu'?cpu():await dispatch();
        times[name].push(performance.now()-start);
        if(values?.length!==expected.length||values.some((v,j)=>v!==expected[j]))throw Error('Small-batch weight mismatch');
      }
      smallBatches.push({pixels:width*16,weights:plan.count,...times});
      engine.cancelGpuBlend();
    }
    const adaptive=createRwg2GpuSampler(engine,gpu);engine.configure('-863592958400900545');
    await adaptive({x:0,z:0,width:16,height:16,step:32});
    const result={available:true,adapter:info?{vendor:info.vendor,architecture:info.architecture,device:info.device,description:info.description}:null,pixels,weights,roundingCases:syntheticValues.length,rows,smallBatches,adaptive:adaptive.stats,states};gpu.setLevel(0);return result;
  })()`},sessionId);
  if(response.exceptionDetails)throw new Error(JSON.stringify(response.exceptionDetails));
  const report=response.result.value;
  report.scope='Isolated headless Chromium WebGPU integration test; exact weight bits and final pixels, not whole-map timing or GPU utilization.';
  report.hashes={};
  for(const file of ['dist/packs/rwg2/selection.js','dist/engine/rwg2-gpu-blend.js','dist/engine/gpu-compute.js'])
    report.hashes[file]=createHash('sha256').update(await readFile(path.join(root,file))).digest('hex');
  await writeFile(process.argv[2]??path.join(root,'docs/rwg2-gpu-verification-2026-11-01.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  if(!report.available)process.exitCode=2;
} finally {
  try{if(socket?.readyState===1)await rpc('Browser.close');}catch{}
  socket?.close();browser.kill();server.close();
}
