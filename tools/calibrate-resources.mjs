import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {validateResources} from '../dist/engine/resources.js';
const root=new URL('../private-packs/runtime-session/',import.meta.url);
const baseBytes=await readFile(new URL('resource-profile.json',root));
const profile=JSON.parse(baseBytes);
const captureDir=new URL('ore-generation/',root);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const generationHashes={};
let previewBytes;
if (existsSync(captureDir)) {
  const bytes=await readFile(new URL('resource-profile.json',captureDir));
  const receipt=await readFile(new URL('resource-capture-receipt.json',captureDir));
  assert.equal(hash(bytes),JSON.parse(receipt).profileSha256,'Generation capture does not match its receipt');
  const captured=JSON.parse(bytes);
  assert.equal(captured.schemaVersion,profile.schemaVersion);
  assert.equal(captured.orePattern,profile.orePattern);
  assert.equal(captured.runtimeOrePattern,profile.runtimeOrePattern);
  assert.equal(captured.dimensions.length,profile.dimensions.length);
  for (const [index,dimension] of profile.dimensions.entries()) {
    const source=captured.dimensions[index];
    const entries=dimension.ores??[], layers=source.ores??[];
    assert.deepEqual([source.id,source.name,source.oreChance,layers.length],
      [dimension.id,dimension.name,dimension.oreChance,entries.length],'Generation capture dimension mismatch');
    for (const [slot,entry] of entries.entries()) {
      const {weight,display,generation}=layers[slot];
      const where=`Generation capture mismatch in dimension ${dimension.id}, candidate ${slot}`;
      assert.deepEqual([weight,display],[entry.weight,entry.display],where);
      assert.ok(typeof generation?.id==='string' && generation.id.length>0,where);
      for (const key of ['minY','maxY','size','density','primary']) assert.ok(Number.isInteger(generation[key]),where);
      assert.ok(generation.minY>=0 && generation.maxY<=255 && generation.maxY-generation.minY>=6
        && generation.size>0 && generation.size<=32767 && generation.density>0 && generation.density<=32767
        && generation.primary>=-2147483648 && generation.primary<=2147483647,where);
      if (display!==null) assert.equal(profile.ores[display].id,generation.id,where);
      if (entry.generation!==undefined) assert.deepEqual(entry.generation,generation,where);
      entry.generation=generation;
    }
  }
  previewBytes=Buffer.from(JSON.stringify(profile));
  for (const [file,data] of [['ore-generation/resource-profile.json',bytes],
      ['ore-generation/resource-capture-receipt.json',receipt],['resource-preview-profile.json',previewBytes]]) {
    generationHashes['private-packs/runtime-session/'+file]=hash(data);
  }
}
const referenceBytes=await readFile(new URL('resource-reference.json',root));
const reference=JSON.parse(referenceBytes);
assert.equal(reference.complete,true,'Incomplete live capture');
const provider=createProspectingProvider(profile,Object.fromEntries(profile.dimensions.map(d=>[d.name,d.id])));
const ap=JSON.parse(await readFile(new URL('asteroid-resource-profile.json',root),'utf8'));
const replaced=new Set(ap.dimensions.map(d=>d.id));
const report={cases:0,dimensions:[],ores:0,fluidFields:0,fluidCells:0,mismatches:0,replacedAsteroidCases:0};
const dimensions=new Set();
function normalize(d,mode) {
  assert.ok(!d.depleted&&!d.currentAmounts?.some(Boolean),'Save state is not a prediction oracle');
  assert.equal(d.source,mode==='ORES'?'PREDICTED':'INITIAL');
  const color=typeof d.color==='number'?'#'+(d.color&0xffffff).toString(16).padStart(6,'0'):d.color;
  const basic={id:d.id,name:d.name,x:d.x,z:d.z,size:d.size,source:d.source,color};
  return mode==='ORES'?{...basic,materials:d.materials,minY:d.minY,maxY:d.maxY,icon:d.icon}:{...basic,amounts:d.amounts};
}
for(const {query:q,response} of reference.cases) {
  // Old Worker 21 used ordinary vein grids here. The new, separate Java oracle supersedes them.
  if(q.marker_mode==='ORES'&&replaced.has(q.dimension)){report.replacedAsteroidCases++;continue;}
  const dimension=profile.dimensions.find(d=>d.id===q.dimension).name;
  const result=validateResources(await provider.predictResources({seed:q.seed,dimension,mode:q.marker_mode,bounds:{minX:q.x,minZ:q.z,maxX:q.x+q.width,maxZ:q.z+q.height}}),q.marker_mode);
  const expected=response.prospecting.deposits;
  assert.deepEqual(result.map(d=>normalize(d,q.marker_mode)),expected.map(d=>normalize(d,q.marker_mode)),q.id);
  report.cases++;dimensions.add(q.dimension);
  if(q.marker_mode==='ORES')report.ores+=result.length;
  else{report.fluidFields+=result.length;report.fluidCells+=result.length*64;}
}
report.dimensions=[...dimensions].sort((a,b)=>a-b);
assert.ok(report.cases>=100&&report.ores>0&&report.fluidFields>0,'Insufficient coverage');
report.hashes={'private-packs/runtime-session/resource-profile.json':hash(baseBytes),
  'private-packs/runtime-session/resource-reference.json':hash(referenceBytes)};
for(const name of ['private-packs/runtime-session/resource-capture-receipt.json','dist/engine/prospecting.js','dist/engine/legacy-ores.js','dist/engine/overworld.js','dist/engine/random.js','dist/engine/resources.js'])
  report.hashes[name]=hash(await readFile(new URL('../'+name,import.meta.url)));
if (previewBytes) {
  await writeFile(new URL('resource-preview-profile.json',root),previewBytes);
  Object.assign(report.hashes,generationHashes);
}
await writeFile(new URL('resource-validation.json',root),JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,hashes:undefined}));
