// Time the normal provider on four adjoining 256-block map batches, on one CPU worker.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {kinds} from '../dist/engine/catalog.js';
import {createProvider} from '../dist/packs/rwg2/factory.js';

const altar='THAUMCRAFT_ELDRITCH_ALTAR';
const excludedKinds=Object.keys(kinds).filter(k=>k!==altar);
const views=[
  ['rwg2','507979294425692645',-256,-256],
  ['rwg2-209','2',-256,-256],
];
const median=values=>values.toSorted((a,b)=>a-b)[Math.floor(values.length/2)];
for(const [pack,seed,x,z] of views){
  const root=new URL('../dist/packs/'+pack+'/',import.meta.url);
  const engine=await import(new URL('selection.js',root));
  assert.equal(typeof engine.altarSurface,'function');
  const profile=JSON.parse(await readFile(new URL('profile.json',root)));
  const base={seed,dimension:'overworld',excludedKinds};
  async function trial(filtered){
    let replays=0;
    const altarSurface=filtered?(x,z)=>{replays++;return engine.altarSurface(x,z);}:undefined;
    const provider=createProvider({...engine,altarSurface},profile);
    // Configure the seed and reset native caches outside the timed region.
    await provider.predictStructures({...base,excludedKinds:Object.keys(kinds),bounds:{minX:0,minZ:0,maxX:1,maxZ:1}});
    async function scan(){
      const pins=[],start=performance.now();
      for(const dz of [0,256])for(const dx of [0,256]){
        const minX=x+dx,minZ=z+dz;
        pins.push(...await provider.predictStructures({...base,bounds:{minX,minZ,maxX:minX+256,maxZ:minZ+256}}));
      }
      return {pins,ms:performance.now()-start};
    }
    const cold=await scan(),count=replays,warm=await scan();
    assert.deepEqual(warm.pins,cold.pins);
    assert.equal(replays,count);
    return {count,pins:cold.pins,cold:cold.ms,warm:warm.ms};
  }
  await trial(false);await trial(true);
  const before=[],after=[];
  for(let n=0;n<7;n++){
    const order=n%2?[true,false]:[false,true];
    for(const filtered of order)(filtered?after:before).push(await trial(filtered));
  }
  const raw=before[0].pins,visible=after[0].pins;
  for(const t of before)assert.deepEqual(t.pins,raw);
  for(const t of after){assert.deepEqual(t.pins,visible);assert.equal(t.count,raw.length);}
  const keys=new Set(visible.map(p=>p.x+','+p.z));
  assert.deepEqual(visible,raw.filter(p=>keys.has(p.x+','+p.z)));
  const report=trials=>({coldMedianMs:median(trials.map(t=>t.cold)),warmMedianMs:median(trials.map(t=>t.warm))});
  console.log(JSON.stringify({pack,seed,x,z,candidates:raw.length,visible:visible.length,before:report(before),after:report(after)}));
}
