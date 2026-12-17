import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {WorkerClient} from '../dist/engine/worker-client.js';
import {validateResources,resourcePoints} from '../dist/engine/resources.js';
const root=new URL('../private-packs/rwg-local-preview/',import.meta.url);
const json=async name=>JSON.parse(await readFile(new URL(name,root),'utf8'));
const config=await json('environment.json'),registry=await json('packs/registry.json');
const descriptor=registry.packs.find(p=>p.id==='local-resources-calibrated');
const thread=new Worker(new URL('../tests/helpers/compute-worker.mjs',import.meta.url),{workerData:{entry:new URL('engine/worker.js',root).href}});
const adapter={postMessage:m=>thread.postMessage(m),terminate:()=>thread.terminate()},client=new WorkerClient(()=>adapter);
thread.on('message',data=>adapter.onmessage({data}));thread.on('error',()=>adapter.onerror());
const counts={};
try {
  for(const dimension of ['asteroids','mehen','kuiper_belt','end']) {
    const q={dimension,seed:'9007199254740993',config,mode:'ORES',bounds:{minX:-2048,minZ:-2048,maxX:2048,maxZ:2048}};
    const values=validateResources(await client.request('predictResources',q),'ORES');
    const asteroids=values.filter(d=>d.kind==='ASTEROID_VEIN'||d.kind==='ASTEROID_SMALL');
    assert.ok(asteroids.length>0);if(dimension!=='end')assert.equal(asteroids.length,values.length);
    const options=descriptor.dimensions.find(d=>d.key===dimension).resourceOptions.ORES;
    assert.ok(asteroids.every(d=>options.some(o=>o.id===d.id)));
    if(dimension!=='end')assert.ok(options.every(o=>o.id.startsWith('asteroid.')));
    const id=asteroids[0].id,points=resourcePoints(values,{id},q.bounds);assert.ok(points.length>0&&points.every(d=>d.id===id&&Number.isInteger(d.y)));
    if(dimension==='end') {
      const structures=await client.request('predictStructures',q),byPosition=new Map(asteroids.map(d=>[`${d.x}:${d.z}`,d]));
      const mapped=structures.filter(d=>['END_NAQUADAH_ASTEROID','END_SCHEELITE_ASTEROID','END_PLATINUM_ASTEROID'].includes(d.kind));assert.ok(mapped.length>0);
      for(const s of mapped){const d=byPosition.get(`${s.x}:${s.z}`);assert.ok(d);assert.equal(s.y,d.y);assert.equal(s.size,d.size);}
    }
    counts[dimension]={deposits:values.length,asteroids:asteroids.length,options:options.length};
  }
  // One installed worker, without reloading the pack between versions.
  const combinations=[['rwg2-smooth-291','gt-2.9'],['rwg-alpha','gt-2.9'],['rwg-alpha','gt-2.8.4'],
    ['rwg2-smooth','gt-2.8.4'],['rwg2-smooth-291','gt-2.8.4'],['rwg2-smooth','gt-2.9']];
  for (const [mode,oreGenerator] of combinations) {
    const legacy=oreGenerator==='gt-2.8.4';
    const point=(dimension,x,z)=>({dimension,mode:'ORES',seed:'3310148732949477122',
      config:{...config,overworldGenerator:mode,oreGenerator,oreTerrainCheck:false},
      bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}});
    const mine=point('overworld',24,24);
    const [ore]=await client.request('predictResources',mine);
    assert.equal(ore.id,legacy?'ore.mix.copper':'ore.mix.lignite');
    if(legacy) {
      const check=await client.request('predictResources',{...mine,verifyPoint:true});
      assert.equal(check.basis,'seed');
      assert.equal(check.options[0].id,ore.id);
    }
    const rock=point('end',-1107,-1582);
    const ores=await client.request('predictResources',rock);
    const structures=await client.request('predictStructures',rock);
    assert.deepEqual(ores.map(v=>[v.id,v.y]),legacy?[['asteroid.vein:ore.mix.tungstate',96]]:[]);
    assert.deepEqual(structures.map(v=>[v.kind,v.y]),legacy?[['END_SCHEELITE_ASTEROID',96]]:[]);
    if (legacy) {
      const ore=await client.request('predictResources',{...rock,verifyPoint:true});
      const poi=await client.request('predictStructures',{...rock,mode:'STRUCTURE',verifyStructure:{kind:structures[0].kind}});
      assert.equal(ore.basis,'legacyAsteroid');
      assert.deepEqual(poi.asteroid,ore.asteroid);
      assert.deepEqual(ore.asteroid.materials.map(m=>m.count),[1463,453,427]);
      assert.equal(ore.asteroid.peakY,95);
    } else {
      const site=point('end',-2036,1037);
      const check=await client.request('predictResources',{...site,verifyPoint:true});
      const poi=await client.request('predictStructures',{...site,mode:'STRUCTURE',verifyStructure:{kind:'END_NAQUADAH_ASTEROID'}});
      assert.equal(check.basis,'endAsteroid');
      assert.deepEqual(poi.asteroid,check.asteroid);
      assert.equal(check.asteroid.peakY,82);
      const rejected=point('end',-1695,1867);
      assert.deepEqual(await client.request('predictResources',rejected),[]);
      assert.deepEqual(await client.request('predictStructures',rejected),[]);
    }
  }
  // Real Alpha terrain and 2.8.4 save observations, including an empty
  // bottom layer and an exhausted neighbour followed by a seed-chunk retry.
  for (const [x,z,first,placed,retries,alternatives,counts] of [
    [-312,-312,'dolomite','garnettin',1,['soapstone'],[24,1]],
    [168,120,'iron','apatite',1,['iron'],[1,24]],
    [-72,-72,'coppertin','gold',2,[],[25]],
  ]) {
    const point={dimension:'overworld',mode:'ORES',seed:'3310148732949477122',
      config:{...config,overworldGenerator:'rwg-alpha',oreGenerator:'gt-2.8.4',oreTerrainCheck:true},
      bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}};
    const items=await client.request('predictResources',point);
    assert.deepEqual(items.map(m=>[m.id,m.heightRerolls]),[['ore.mix.'+placed,retries]]);
    const check=await client.request('predictResources',{...point,verifyPoint:true});
    assert.equal(check.basis,'legacyOreTerrain');
    assert.deepEqual(check.options[0],items[0]);
    assert.deepEqual(check.options.slice(1).map(m=>m.id),alternatives.map(name=>'ore.mix.'+name));
    assert.deepEqual(check.orderCounts,counts);
    point.config.oreTerrainCheck=false;
    assert.deepEqual((await client.request('predictResources',point)).map(m=>m.id),['ore.mix.'+first]);
  }
  console.log(JSON.stringify({installedWorker:true,counts,combinations:combinations.length,mismatches:0}));
} finally {client.close();await thread.terminate();}
