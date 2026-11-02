// Compare shipped generators at identical seeds/coordinates, not identical
// terrain: the algorithms intentionally produce different worlds.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as alpha from '../private-packs/rwg-terrain-browser/selection.js';
import * as smooth from '../dist/packs/rwg2/selection.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';
const read=async name=>JSON.parse(await readFile(new URL('../'+name,import.meta.url),'utf8'));
const alphaProfile=await read('private-packs/rwg-terrain-browser/profile.json');
const registry={get:key=>key===undefined?null:{index:Number(key)}};
const keys=Object.fromEntries(Array.from({length:512},(_,i)=>[i,String(i)]));
const make=kind=>createRwgProvider(kind==='alpha'?alpha:smooth,kind==='alpha'?alphaProfile:{noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},keys,{registry,compactSampling:kind==='smooth',yieldTask:async()=>{}});
for(const kind of ['alpha','smooth'])await make(kind).sampleBiomes({seed:'0',dimension:'overworld',x:0,z:0,width:16,height:16,step:8});
const rows=[];
for(const [seed,x,z] of [['-47',-12288,0],['0',0,0],['9007199254740993',4096,-4096]]){
  const trials=[];
  const q={seed,dimension:'overworld',x,z,width:128,height:128,step:32};
  for(let trial=0;trial<3;trial++){
    const values={};
    for(const kind of trial%2?['smooth','alpha']:['alpha','smooth']){
      const provider=make(kind),start=performance.now(),data=await provider.sampleBiomes(q);
      values[kind]={ms:performance.now()-start,hash:createHash('sha256').update(data).digest('hex')};
    }
    trials.push(values);
  }
  const median=k=>trials.map(t=>t[k].ms).sort((a,b)=>a-b)[1];
  const row={query:q,alphaMs:median('alpha'),smoothMs:median('smooth'),ratio:median('smooth')/median('alpha'),trials};rows.push(row);console.log(JSON.stringify(row));
}
const hash=async p=>createHash('sha256').update(await readFile(new URL('../'+p,import.meta.url))).digest('hex');
const report={scope:'Isolated Node CPU providers, 128x128 final samples at step32; median of three alternating trials, fresh provider/seed caches; equal seeds/positions but intentionally different generated terrain. Excludes worker dispatch, drawing, structures and browser wall time.',rows,
  hashes:{alpha:await hash('private-packs/rwg-terrain-browser/selection.js'),smooth:await hash('dist/packs/rwg2/selection.js'),provider:await hash('dist/engine/rwg-provider.js')}};
await writeFile(new URL('../docs/overworld-refinement-comparison-2026-11-01.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
