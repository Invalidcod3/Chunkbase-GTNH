import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {oreHeightLayers} from '../dist/data/overworld-ore-heights.js';
import {createProvider as createModernTerrain} from '../dist/packs/rwg2-209/factory.js';
import {XstrRandom,oreSelectionSeed,createProspectingProvider,validateProspectingProfile,fluidAmounts} from '../dist/engine/prospecting.js';
const ore={id:'ore.test',name:'Test',materials:'A',minY:4,maxY:40,color:'#123456'};
const profile={schemaVersion:1,orePattern:'EQUAL_SPACING',ores:{a:ore},dimensions:[{id:0,oreChance:100,ores:[{weight:1,display:'a'}],fluidWeight:1,fluids:[{weight:1,minRoot:10,drawBound:20,display:{id:'oil',name:'Oil',color:'#000000'}}]}]};
const query={seed:'9007199254740993',dimension:'overworld',bounds:{minX:-257,minZ:-129,maxX:255,maxZ:383},mode:'ORES'};
test('XSTR and signed-byte hashes replay independent original JVM fixtures',async()=>{
 const rows=JSON.parse(await readFile(new URL('fixtures/xstr.json',import.meta.url),'utf8'));let r,previous;
 for(const [seed,i,bound,value,double,float,hash] of rows){
  if(seed!==previous){r=new XstrRandom(seed);previous=seed;}
  assert.equal(r.nextInt(1000),Number(bound));assert.equal(r.nextLong().toString(),value);assert.equal(r.nextDouble(),Number(double));assert.equal(r.nextFloat(),Math.fround(Number(float)));
  assert.equal(oreSelectionSeed(BigInt.asIntN(64,BigInt(seed)+BigInt(i))).toString(),hash);
 }
});
test('negative partial bounds cover intersecting ore chunks and fluid fields; split queries agree',async()=>{
 const p=createProspectingProvider(profile,{overworld:0});
 const sort=a=>[...new Map(a.map(d=>[`${d.x}:${d.z}`,d])).values()].sort((a,b)=>a.z-b.z||a.x-b.x);
 for(const mode of ['ORES','FLUID']){
  const full=await p.predictResources({...query,mode});
  const left=await p.predictResources({...query,mode,bounds:{...query.bounds,maxX:-3}});
  const right=await p.predictResources({...query,mode,bounds:{...query.bounds,minX:-3}});
  assert.deepEqual(sort([...left,...right]),sort(full));assert.ok(full.length>0);
  if(mode==='ORES')assert.ok(full.some(d=>d.x<0)&&full.every(d=>(((d.x-8)/16)%3+3)%3===1));
  else assert.equal(full[0].x,-384);
 }
});
test('ordinary veins keep the full chunk scan order across partial edges and negative legacy coordinates',async()=>{
 for(const orePattern of ['EQUAL_SPACING','LEGACY']){
  const p=createProspectingProvider({...profile,orePattern},{overworld:0});
  const match=n=>orePattern==='EQUAL_SPACING'?(n%3+3)%3===1:Math.abs(n)%3===1;
  for(const [minX,minZ] of [[-143,-157],[-32,-17],[-16,-1],[0,0],[8,21],[37,-124],[-30000000,29999712]]){
   for(const [w,h] of [[1,1],[16,15],[17,97],[264,288]]){
    const bounds={minX,minZ,maxX:minX+w,maxZ:minZ+h}, expected=[];
    for(let z=Math.floor(minZ/16);z*16<bounds.maxZ;z++)
     for(let x=Math.floor(minX/16);x*16<bounds.maxX;x++)
      if(match(x)&&match(z))expected.push([16*x+8,16*z+8]);
    const rows=await p.predictResources({...query,bounds});
    assert.deepEqual(rows.map(d=>[d.x,d.z]),expected);
   }
  }
 }
});

test('GT fluid selection retains inclusive zero-weight entries and invisible ore candidates',async()=>{
 const altered=structuredClone(profile);altered.dimensions[0].fluids.unshift({weight:0,minRoot:0,drawBound:1,display:null});
 altered.dimensions[0].ores=[{weight:1,display:null}];
 const p=createProspectingProvider(altered,{overworld:0});
 assert.deepEqual(await p.predictResources({...query,mode:'FLUID',seed:'0',bounds:{minX:0,minZ:0,maxX:1,maxZ:1}}),[]);
 assert.deepEqual(await p.predictResources(query),[]);
});
test('provider isolates seeds and profile edits, rejects changed dimension IDs and supports cancellation',async()=>{
 const source=structuredClone(profile),controller=new AbortController();
 const p=createProspectingProvider(source,{overworld:0});const first=await p.predictResources(query);
 source.dimensions[0].ores=[];await p.predictResources({...query,seed:'-1'});assert.deepEqual(await p.predictResources(query),first);
 assert.equal(await p.predictResources({...query,dimension:'unknown'}),null);
 await assert.rejects(p.predictResources({...query,config:{dimensionIds:{overworld:1}}}),/ID/);
 const interrupt=createProspectingProvider(profile,{overworld:0},{now:(()=>{let n=0;return()=>n+=20;})(),yieldTask:async()=>controller.abort()});
 await assert.rejects(interrupt.predictResources(query,{signal:controller.signal}),/CANCELLED/);
 await assert.rejects(p.predictResources({...query,seed:'9223372036854775808'}));
});
test('malformed profiles and excessive result areas are rejected',async()=>{
 const bad=structuredClone(profile);bad.dimensions.push(bad.dimensions[0]);assert.throws(()=>validateProspectingProfile(bad));
 const p=createProspectingProvider(profile,{overworld:0});await assert.rejects(p.predictResources({...query,bounds:{minX:0,minZ:0,maxX:30000000,maxZ:30000000}}));
 await assert.rejects(p.predictResources({...query,bounds:{minX:0,minZ:0,maxX:1,maxZ:2000000}}),/区块过多/);
 assert.throws(()=>new XstrRandom(0).nextInt(0));
});
test('fluid float multiplication saturates like a Java int cast',()=>{
 const amounts=fluidAmounts({minRoot:1e8,drawBound:1},new XstrRandom(0));
 assert.equal(amounts.length,64);assert.ok(amounts.every(v=>v===322122));
});

test('captured heights drive the map and point verification independently of display heights',async()=>{
 const input=structuredClone(profile);
 const generation={id:ore.id,minY:100,maxY:106,size:16,density:2,primary:35};
 input.dimensions[0].ores=[{weight:1,display:'a',generation},{weight:0,display:null}];
 input.dimensions.push({id:-1,oreChance:100,ores:[{weight:1,display:'a',generation:{...generation,minY:249,maxY:255}}]});
 const provider=createProspectingProvider(input,{overworld:0,nether:-1});
 const request={...query,seed:'0',bounds:{minX:24,minZ:24,maxX:25,maxZ:25}};
 const surface={oreTerrainSampler:()=>()=>95,oreHostProbe:()=>({rocks:(_x,_z,lo,hi)=>
   Math.max(0,Math.min(hi,95)-lo+1)})};
 const context={getBiomeProvider:()=>surface};
 assert.deepEqual(await provider.predictResources(request,context),[]);
 assert.deepEqual(await provider.verifyOrePoint(request,context),{basis:'terrain',options:[null]});
 const [first]=await provider.predictResources({...request,config:{oreTerrainCheck:false}},context);
 assert.deepEqual([first.id,first.minY,first.maxY],[ore.id,ore.minY,ore.maxY]);
 const [nether]=await provider.predictResources({...request,dimension:'nether',config:{oreTerrainCheck:false}});
 assert.deepEqual([nether.minY,nether.maxY,nether.candidateMinY,nether.candidateMaxY],[249,255,248,255]);
});

test('incomplete or invalid captured placement preserves the seed preview and warns only when terrain is requested',async()=>{
 const input=structuredClone(profile);
 const generation={id:ore.id,minY:100,maxY:106,size:16,density:2,primary:35};
 input.dimensions[0].id=-1;
 const request={...query,seed:'0',dimension:'nether',bounds:{minX:24,minZ:24,maxX:25,maxZ:25}};
 const [original]=await createProspectingProvider(input,{nether:-1}).predictResources(request);
 for(const second of [{weight:1,display:'a'}, ...[
   {id:'wrong'}, {maxY:105}, {size:0}, {density:0}, {primary:2147483648},
 ].map(fields=>({weight:1,display:'a',generation:{...generation,...fields}}))]) {
   input.dimensions[0].ores=[{weight:1,display:'a',generation},second];
   const provider=createProspectingProvider(input,{nether:-1});
   const reasons=[],context={onTerrainFallback:reason=>reasons.push(reason)};
   assert.deepEqual(await provider.predictResources(request,context),[original]);
   assert.deepEqual(await provider.predictResources({...request,config:{oreTerrainCheck:false}},context),[original]);
   assert.deepEqual(reasons,['ore-table']);
   assert.equal(await provider.verifyOrePoint(request),undefined);
 }
});

test('an invisible captured candidate does not appear as a no-generation result',async()=>{
 const input=structuredClone(profile);
 input.dimensions[0].ores=[{weight:1,display:null,
   generation:{id:'ore.hidden',minY:100,maxY:106,size:16,density:2,primary:35}}];
 const provider=createProspectingProvider(input,{overworld:0});
 const request={...query,seed:'0',bounds:{minX:24,minZ:24,maxX:25,maxZ:25}};
 const context={getBiomeProvider:()=>({oreTerrainSampler:()=>()=>255,oreHostProbe:()=>({rocks:(_x,_z,lo,hi)=>hi-lo+1})})};
 assert.deepEqual(await provider.predictResources(request,context),[]);
 assert.equal(await provider.verifyOrePoint(request,context),null);
});

test('modern Overworld height trial replays GT draws and follows the selected seed and generator',async()=>{
 const input=structuredClone(profile);
 input.dimensions[0].ores=oreHeightLayers.map(l=>({weight:l.weight,display:l.id}));
 input.ores=Object.fromEntries(oreHeightLayers.map(l=>[l.id,{...ore,id:l.id,minY:Math.max(0,l.minY-6),maxY:l.maxY-6}]));
 const provider=createProspectingProvider(input,{overworld:0});
 const engine=await import('../dist/packs/rwg2-209/selection.js');
 const terrain=createModernTerrain(engine,JSON.parse(await readFile(new URL('../dist/packs/rwg2-209/profile.json',import.meta.url))));
 const ctx={getBiomeProvider:()=>terrain};
 const predict=async(seed,x,z,config={},context=ctx)=>(await provider.predictResources({...query,seed,config,bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}},context))[0];
 const first=['3310148732949477122',1080,-1128];
 assert.equal((await predict(...first,{oreTerrainCheck:false})).id,'ore.mix.lignite');
 assert.equal((await predict(...first,{overworldGenerator:'rwg2-smooth'})).id,'ore.mix.lignite');
 assert.equal((await predict(...first,{overworldGenerator:'rwg-alpha'})).id,'ore.mix.lignite');
 const revised=await predict(...first);
 assert.equal(revised.id,'ore.mix.gold');assert.equal(revised.heightRerolls,1);
 const next=await predict('-768280173594230661',13272,-20280);
 assert.equal(next.id,'ore.mix.salts');assert.equal(next.heightRerolls,2);
 assert.deepEqual(await predict(...first),revised);
 const tall={getBiomeProvider:()=>({oreTerrainSampler:()=>()=>255})};
 assert.equal((await predict(...first,{},tall)).id,'ore.mix.lignite');
 const reasons=[];
 for(const getBiomeProvider of [undefined,()=>null,()=>({}),async()=>{throw Error('offline');}]){
   const marker=await predict(...first,{},{getBiomeProvider,onTerrainFallback:r=>reasons.push(r)});
   assert.equal(marker.id,'ore.mix.lignite');
   assert.equal(marker.heightRerolls,undefined);
 }
 assert.deepEqual(reasons,Array(4).fill('overworld-terrain'));
 assert.deepEqual(await predict(...first),revised);
});
