// Isolated CPU sampling of the actual compiled map engine at maximum zoom out.
import {Session} from 'node:inspector';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const enginePath=process.argv[3]?pathToFileURL(path.resolve(process.argv[3])):new URL('../dist/packs/rwg2/selection.js',import.meta.url);
const engine=await import(enginePath);
const label=process.argv[2]||'before',dir=new URL('../.test-work/rwg2-performance/',import.meta.url);
await mkdir(dir,{recursive:true});
const session=new Session();session.connect();
const post=(method,params={})=>new Promise((resolve,reject)=>session.post(method,params,(e,r)=>e?reject(e):resolve(r)));
engine.configure('0');engine.finalSamples(0,0,16,16,32);
await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:1000});await post('Profiler.start');
const rows=[];
for(const q of [{seed:'-47',x:-12288,z:0},{seed:'0',x:0,z:0},{seed:'9007199254740993',x:4096,z:-4096}]){
  if(process.argv[4])q.seed=process.argv[4];
  engine.configure(q.seed);const t=performance.now(),data=engine.finalSamples(q.x,q.z,128,128,32);
  rows.push({...q,width:128,height:128,step:32,ms:performance.now()-t,hash:createHash('sha256').update(new Uint16Array(data)).digest('hex')});
}
const {profile}=await post('Profiler.stop');session.disconnect();
const nodes=new Map(profile.nodes.map(n=>[n.id,n])),counts=new Map();
for(const id of profile.samples||[])counts.set(id,(counts.get(id)||0)+1);
const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,25).map(([id,samples])=>({name:nodes.get(id).callFrame.functionName,samples,percent:+(samples/profile.samples.length*100).toFixed(2)}));
const parents=new Map(profile.nodes.flatMap(n=>(n.children||[]).map(c=>[c,n.id]))),inclusiveCounts=new Map();
for(let id of profile.samples){const names=new Set();while(nodes.has(id)){names.add(nodes.get(id).callFrame.functionName);id=parents.get(id);}for(const name of names)inclusiveCounts.set(name,(inclusiveCounts.get(name)||0)+1);}
const inclusive=[...inclusiveCounts].filter(([name])=>name).sort((a,b)=>b[1]-a[1]).slice(0,25).map(([name,samples])=>({name,percent:+(samples/profile.samples.length*100).toFixed(2)}));
const report={scope:'Node CPU engine only, 128x128 final samples at step 32; one worker, cold seed caches. Not browser wall time. Inclusive percentages overlap and must not be added.',label,rows,top,inclusive,engineSha256:createHash('sha256').update(await readFile(enginePath)).digest('hex')};
await writeFile(new URL('profile-'+label+'.cpuprofile',dir),JSON.stringify(profile));
await writeFile(new URL('profile-'+label+'.json',dir),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
