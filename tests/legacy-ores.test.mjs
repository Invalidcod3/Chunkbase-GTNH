import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {oreHeightLayers} from '../dist/data/overworld-ore-heights.js';
import {netherOreLayers} from '../dist/data/nether-ore-heights.js';
import {twilightOreLayers} from '../dist/data/twilight-ore-heights.js';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {validateResources} from '../dist/engine/resources.js';
import {createAsteroidProvider,asteroidKinds} from '../dist/engine/asteroids.js';
import {selectAsteroidResource} from '../dist/engine/asteroid-resources.js';
import {supportsOreTerrain} from '../dist/engine/overworld.js';
import {createRwgProvider} from '../dist/engine/rwg-provider.js';

const ids={overworld:0,nether:-1,twilight:7,end:1};
const seed='3310148732949477122';
const alpha={overworldGenerator:'rwg-alpha'},smooth={overworldGenerator:'rwg2-smooth',oreTerrainCheck:false};
const bounds={minX:-2048,minZ:-2048,maxX:2048,maxZ:2048};
const query=(dimension,config=alpha)=>({dimension,seed,mode:'ORES',config,bounds});
const display=id=>({id,name:id,color:'#112233',minY:0,maxY:255});
const mixes={naquadah:30,gold:160,cassiterite:50,tetrahedrite:70,copper:80,nickel:40,platinum:5,
  molybdenum:5,tungstate:10,manganese:20,olivine:60,lapis:40,beryllium:30};
const veins=Object.entries(mixes).map(([name,weight])=>({weight,display:display('asteroid.vein:ore.mix.'+name)}));
const config={enabled:true,probability:4,minY:50,maxY:100,minRadius:5,maxRadius:15};
const end={heeEnabled:true,chaosEnabled:true,chaosSeparation:10000,chaosRadius:200};
const asteroidProfile={schemaVersion:1,algorithm:'galacticgreg-asteroid-resources',end,
  dimensions:[{id:1,routing:'end',config,materials:[{veins,small:[]}]}]};
const structureProfile={schemaVersion:1,algorithm:'galacticgreg-current',...config,...end,
  materials:[veins.map(e=>({name:e.display.id.slice('asteroid.vein:'.length),weight:e.weight}))]};
const profile={schemaVersion:1,orePattern:'EQUAL_SPACING',ores:{},dimensions:[{id:1}]};
for(const [id,layers] of [[0,oreHeightLayers],[-1,netherOreLayers],[7,twilightOreLayers]]) {
  const ores=layers.map(layer=>{
    const key=id+':'+layer.id;
    profile.ores[key]=display(layer.id);
    return {weight:layer.weight,display:key,generation:layer};
  });
  profile.dimensions.push({id,ores:ores.reverse(),oreChance:100});
}
const resources=createProspectingProvider(profile,ids,{asteroidProfile,now:()=>0});
const hash=rows=>createHash('sha256').update(rows.join('\n')+'\n').digest('hex');

// JVM GT5U 5.09.51.482. First dimension-eligible mix, before block placement.
// Reference rows are in chunk Z/X order, independent of the browser pack's order.
test('Alpha reproduces the 2.8.4 global rolls and never replays 2.9 terrain retries',async()=>{
  for(const [dimension,digest] of [
    ['overworld','24f299700be72f2c0019f6c078c638448173bfcb13e5c40e96c157b0c072132b'],
    ['nether','1c983a00dab414fd254db4afdbbdfee7ec7a6289d28aeeec0dfabbe8603ed8f6'],
    ['twilight','14476d268aeae752c030ac938bc39e69db93b1b56995bc8f4491566ea7602132'],
  ]) {
    const q=query(dimension,{...alpha,oreTerrainCheck:false});
    let loads=0;
    const values=validateResources(await resources.predictResources(q,{getBiomeProvider:()=>{loads++;}}),'ORES');
    assert.equal(loads,0);
    assert.equal(values.length,7396);
    assert.equal(hash(values.map(v=>[v.id,v.x,v.z].join(' '))),digest);
    assert.ok(values.every(v=>v.configuredHeight && !v.heightRerolls && v.certainty==='POSSIBLE'));
    assert.equal(supportsOreTerrain(dimension,alpha),dimension==='overworld');
    assert.equal(await resources.verifyOrePoint({...q,bounds:{minX:24,minZ:24,maxX:25,maxZ:25}}),undefined);
    if (dimension==='twilight') {
      const coal=values.find(v=>v.id==='ore.mix.coal');
      assert.deepEqual([coal.minY,coal.maxY],[30,80]);
    }
  }
});

const point=(x,z)=>({...query('overworld',{...alpha,oreGenerator:'gt-2.8.4'}),
  bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}});
const terrain=sample=>({getBiomeProvider:()=>({legacyOreTerrainSampler:()=>sample})});

test('2.8.4 uses separate XSTR streams for global rolls, height and bottom-layer placement',async()=>{
  // Audit284. These heights are rock ceilings, after the Alpha topsoil allowance.
  for(const [x,z,ceiling,id,base,retries] of [
    [-312,-312,66,'garnettin',50,1], // first choice dolomite, Y182
    [-312,-312,182,'dolomite',182,0], // no overlap tests the base itself
    [-312,-312,49,'soapstone',20,2],
    [168,120,65,'apatite',54,1], // iron in rock but no ore placed in the overlap
    [-264,24,71,'magnetite',72,0], // overlap tests the bottom layer at Y71
    [-72,-72,56,'gold',50,2], // after eight failed placements, try the seed chunk
  ]) {
    const q=point(x,z),context=terrain(()=>ceiling);
    const [m]=validateResources(await resources.predictResources(q,context),'ORES');
    assert.deepEqual([m.id,m.candidateMinY,m.candidateMaxY,m.heightRerolls??0],['ore.mix.'+id,base-1,base+7,retries]);
    assert.equal(m.certainty,'POSSIBLE');
    const result=await resources.verifyOrePoint(q,context);
    assert.equal(result.basis,'legacyOreHeights');
    assert.deepEqual(result.options[0],m);
    assert.equal(result.orderCounts.reduce((a,b)=>a+b),25);
  }
  const probes=[];
  assert.deepEqual(await resources.predictResources(point(-312,-312),terrain((x,z)=>{probes.push([x,z]);return 0;})),[]);
  assert.equal(probes.length,16);
  assert.deepEqual(probes[0],[-345,-343]);
  assert.ok(probes.slice(8).every(([x,z])=>x>=-318 && z>=-318));
});

test('2.8.4 point replay checks each first chunk, prioritizes the northwest and ranks distinct alternatives',async()=>{
  const q=point(-312,-312);
  const probes=new Set();
  const ctx={getBiomeProvider:()=>({
    legacyOreTerrainSampler:()=>()=>182,
    legacyOreHostProbe:()=> (x,y,z)=>{
      probes.add(Math.floor((x+320-2)/16)+','+Math.floor((z+320-2)/16));
      return y<=182 && !(x===-345 && z===-343 && y>20);
    },
  })};
  const [marker]=await resources.predictResources(q,ctx);
  assert.equal(marker.id,'ore.mix.dolomite');
  assert.equal(probes.size,0);
  const result=await resources.verifyOrePoint(q,ctx);
  assert.equal(result.basis,'legacyOreTerrain');
  assert.equal(probes.size,25);
  assert.deepEqual(result.options.map(m=>[m.id,m.candidateMinY,m.candidateMaxY]),[
    ['ore.mix.soapstone',19,27],['ore.mix.dolomite',181,189],['ore.mix.garnettin',49,57],
  ]);
  assert.deepEqual(result.orderCounts,[1,21,3]);
  assert.equal(await resources.verifyOrePoint({...q,config:{...q.config,oreTerrainCheck:false}},ctx),undefined);
  const empty=await resources.verifyOrePoint(q,{getBiomeProvider:()=>({legacyOreHostProbe:()=>()=>false})});
  assert.deepEqual(empty,{basis:'legacyOreTerrain',options:[null],orderCounts:[25]});
});

test('2.8.4 point checks discard partial terrain on failure and stop when cancelled',async()=>{
  const q=point(-312,-312);
  let calls=0;
  const ctx={getBiomeProvider:()=>({
    legacyOreTerrainSampler:()=>()=>66,
    legacyOreHostProbe:()=>()=>{if (++calls>3) throw Error('incomplete chunk');return true;},
  })};
  const fallback=await resources.verifyOrePoint(q,ctx);
  assert.equal(calls,4);
  assert.equal(fallback.basis,'legacyOreHeights');
  assert.deepEqual(fallback.orderCounts,[25]);
  assert.equal(fallback.options[0].id,'ore.mix.garnettin');
  const controller=new AbortController();
  let t=0;
  const cancelling=createProspectingProvider(profile,ids,{now:()=>t+=20,yieldTask:()=>controller.abort()});
  calls=0;
  await assert.rejects(cancelling.verifyOrePoint(q,{...ctx,signal:controller.signal}),/CANCELLED/);
  assert.equal(calls,1);
});

test('missing Alpha heights restore the first draw even mid-retry and cancellation propagates',async()=>{
  const q=point(-312,-312);
  const first=await resources.predictResources({...q,config:{...q.config,oreTerrainCheck:false}});
  assert.equal(first[0].id,'ore.mix.dolomite');
  let calls=0;
  for(const ctx of [{},{getBiomeProvider:()=>({})},terrain(()=>NaN),terrain(()=>{
    if (++calls===1) return 65;
    throw Error('terrain');
  })]) {
    const reasons=[];
    assert.deepEqual(await resources.predictResources(q,{...ctx,onTerrainFallback:r=>reasons.push(r)}),first);
    assert.deepEqual(reasons,['overworld-terrain']);
  }
  assert.deepEqual(await resources.verifyOrePoint(q),{basis:'oreFirstDraw',options:first});
  await assert.rejects(resources.predictResources(q,terrain(()=>{throw Error('CANCELLED');})),/CANCELLED/);
});

test('Alpha height columns are cached per seed and released with the terrain provider',()=>{
  let configured,calls=0;
  const map=createRwgProvider({
    configure(seed){configured=seed;},
    rawHeight(x,z){calls++;return Number(configured)+x+z+0.8;},
  },{noise:'perlin',groups:{snow:[],cold:[],hot:[],wet:[],small:[]}},{});
  const a=map.legacyOreTerrainSampler({seed:'3'});
  assert.equal(a(-1,65),64);assert.equal(a(-1,65),64);assert.equal(calls,1);
  const b=map.legacyOreTerrainSampler({seed:'7'});
  assert.equal(b(-1,65),68);assert.equal(a(-1,65),64);
  map.releaseCaches();assert.equal(a(-1,65),64);assert.equal(calls,4);
});

test('Alpha End ore and structure layers agree with JVM rolls, including Java int overflow and 2.9 round trips',async()=>{
  const structures=createAsteroidProvider(structureProfile,{resourceProfile:asteroidProfile,now:()=>0});
  const before=query('end',smooth);
  const modern=await resources.predictResources(before);
  const prior=await structures.predictStructures(before);
  for(const [s,offset,digest] of [
    [seed,0,'47e12c8acef89a73febd9d3d0391fc16878c9c2cb4ae368368391ea03936b37d'],
    ['0',1600000,'0f3a002afc41756e2eb3df253eb39d973c8c86c9d69528c90207b3667a80044b'],
  ]) {
    const q={...query('end'),seed:s,bounds:{minX:offset-2048,maxX:offset+2048,minZ:-offset-2048,maxZ:2048-offset}};
    const rocks=validateResources(await resources.predictResources(q),'ORES');
    const name=v=>v.id.slice('asteroid.vein:'.length);
    assert.equal(hash(rocks.map(v=>[name(v),v.x,v.y,v.z,v.size].join(' '))),digest);
    assert.ok(rocks.every(v=>v.legacyAsteroid && v.certainty==='POSSIBLE' && v.minY===v.y-15 && v.maxY===v.y+13));
    const expected=rocks.filter(v=>asteroidKinds[name(v)]).map(v=>[asteroidKinds[name(v)],v.x,v.y,v.z]);
    const select=items=>items.filter(v=>v.kind.endsWith('_ASTEROID')).map(v=>[v.kind,v.x,v.y,v.z]);
    assert.equal(expected.length,6);
    assert.deepEqual(select(await structures.predictStructures(q)),expected);
    const excludedKinds=['END_NAQUADAH_ASTEROID'];
    assert.deepEqual(select(await structures.predictStructures({...q,excludedKinds})),expected.filter(([kind])=>!excludedKinds.includes(kind)));
  }
  assert.deepEqual(await resources.predictResources(before),modern);
  assert.deepEqual(await structures.predictStructures(before),prior);
});

test('2.8.4 End triggers only on zero from the original 300-way XSTR draw',async()=>{
  const config={...smooth,oreGenerator:'gt-2.8.4'};
  // Chunk rolls from GT5U 5.09.51.482 in Audit284, independent of the 2.9 probability setting.
  for(const [cx,cz,roll] of [[-70,-99,0],[-86,74,1],[-89,68,299]]) {
    const q={...query('end',config),bounds:{minX:cx*16,minZ:cz*16,maxX:cx*16+16,maxZ:cz*16+16}};
    const rocks=(await resources.predictResources(q)).filter(v=>v.kind==='ASTEROID_VEIN');
    assert.deepEqual(rocks.map(v=>[v.x,v.y,v.z]),roll===0?[[-1107,96,-1582]]:[],`roll ${roll}`);
  }
});

test('both End algorithms recover every independently located asteroid in the continuous save area',async()=>{
  // One natural large ore nearest each measured cluster's centroid. These are
  // block positions, not generator starts. A block may cross the scan boundary.
  const samples=JSON.parse(await readFile(new URL('./fixtures/end-asteroid-ores.json',import.meta.url)));
  const pack=structuredClone(asteroidProfile);
  pack.dimensions[0].materials.push(structuredClone(pack.dimensions[0].materials[0]));
  const api=createProspectingProvider(profile,ids,{asteroidProfile:pack,now:()=>0});
  for(const [oreGenerator,count] of [['gt-2.8.4',10],['gt-2.9',87]]) {
    const q={...query('end',{...alpha,oreGenerator}),bounds:{minX:-2048,minZ:1024,maxX:-1024,maxZ:2048}};
    const rocks=(await api.predictResources(q)).filter(v=>v.kind==='ASTEROID_VEIN');
    assert.equal(rocks.length,count);
    assert.equal(samples[oreGenerator].length,count);
    const recovered=new Set();
    for(const rock of rocks) {
      const {x,z}=rock;
      const {asteroid:a}=await api.verifyOrePoint({...q,bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}});
      const width=a.maxX-a.minX+1,depth=a.maxZ-a.minZ+1;
      const matches=samples[oreGenerator].filter(([mix,bx,by,bz,material])=>{
        if(rock.id!=='asteroid.vein:ore.mix.'+mix || bx<a.minX || bx>a.maxX ||
           by<a.minY || by>a.maxY || bz<a.minZ || bz>a.maxZ)return false;
        const index=((by-a.minY)*depth+bz-a.minZ)*width+bx-a.minX;
        return a.materials[a.blocks[index]-2]?.id===material;
      });
      assert.equal(matches.length,1,`${oreGenerator} at ${x},${z}`);
      recovered.add(matches[0]);
    }
    assert.equal(recovered.size,count);
  }
});

test('2.8.4 End replays match saved natural ore coordinates and material IDs in Y/Z/X order',async()=>{
  // Audit284 DIM1, all large ores of the mix within 81 x 29 x 81 around (x+8,y-1,z+8).
  const config={...smooth,oreGenerator:'gt-2.8.4',oreTerrainCheck:false};
  const structures=createAsteroidProvider(structureProfile,{resourceProfile:asteroidProfile,now:()=>0});
  for (const [x,z,n,digest] of [
    [-1107,-1582,2343,'8edeaeea2cea207f177a6a6846b8fbd517a5277035cd13fef0d68590ab62313c'],
    [-2020,1062,2216,'af40c1f6f1ddea63e25ab7ccc3997407862730eba4ccbeb433e87360da747c83'],
    [-1870,1078,1496,'36deb26a3c0e59d193e9236b7872d618acff630d6b8757a38e4b394446bac9a1'],
  ]) {
    const q={...query('end',config),bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}};
    const result=await resources.verifyOrePoint(q);
    assert.equal(result.basis,'legacyAsteroid');
    assert.deepEqual(result.options,await resources.predictResources(q));
    const a=result.asteroid,rows=[];
    let i=0;
    for(let y=a.minY;y<=a.maxY;y++)for(let z=a.minZ;z<=a.maxZ;z++)for(let x=a.minX;x<=a.maxX;x++) {
      const code=a.blocks[i++];
      if(code>=2)rows.push([x,y,z,a.materials[code-2].id].join(' '));
    }
    assert.equal(i,a.blocks.length);
    assert.equal(rows.length,n);
    assert.equal(hash(rows),digest);
    if(x===-1107) {
      assert.deepEqual(a.ores,{minX:-1110,maxX:-1071,minY:84,maxY:107,minZ:-1586,maxZ:-1562});
      assert.equal(a.peakY,95);
      assert.deepEqual(a.materials.map(m=>[m.id,m.count]),[[910,1463],[841,453],[6,427]]);
      const verifyStructure={kind:'END_SCHEELITE_ASTEROID'};
      const other=await structures.verifyStructurePoint({...q,verifyStructure});
      assert.deepEqual(other.asteroid,a);
      assert.equal(other.options[0].kind,verifyStructure.kind);
      assert.equal(await structures.verifyStructurePoint({...q,verifyStructure,config:smooth}),undefined);
      assert.equal(await resources.verifyOrePoint({...q,config:smooth}),undefined);
    }
  }
});

test('End replay handles zero XSTR, stale pins, custom tables and cancellation',async()=>{
  const q={...query('end'),seed:'0',bounds:{minX:0,minZ:0,maxX:1,maxZ:1}};
  assert.deepEqual(await resources.verifyOrePoint(q),{basis:'legacyAsteroidEmpty',options:[null]});
  assert.deepEqual(await resources.verifyOrePoint({...q,seed}),{basis:'seed',options:[null]});
  const custom=structuredClone(asteroidProfile);
  custom.dimensions[0].materials[0].veins[0].weight++;
  assert.equal(await createProspectingProvider(profile,ids,{asteroidProfile:custom}).verifyOrePoint(q),undefined);
  const controller=new AbortController();
  let t=0;
  const provider=createProspectingProvider(profile,ids,{asteroidProfile,now:()=>t++,yieldTask:()=>controller.abort()});
  const bounds={minX:-1107,minZ:-1582,maxX:-1106,maxZ:-1581};
  await assert.rejects(provider.verifyOrePoint({...q,bounds,seed},{signal:controller.signal}),/CANCELLED/);
});

test('2.9 End rejects the probability endpoint in both map layers while preserving the desktop oracle',async()=>{
  const q={...query('end',smooth),bounds:{minX:-1695,minZ:1867,maxX:-1694,maxZ:1868}};
  const desktop=selectAsteroidResource(BigInt(seed),1,-1695>>4,1867>>4,asteroidProfile.dimensions[0]);
  assert.equal(desktop.id,'asteroid.vein:ore.mix.platinum');
  const structures=createAsteroidProvider(structureProfile,{resourceProfile:asteroidProfile});
  assert.deepEqual(await resources.predictResources(q),[]);
  assert.deepEqual(await structures.predictStructures(q),[]);
});

test('2.9 replays calibrated End ores and small ores from the Audit290 save in Y/Z/X order',async()=>{
  const pack=structuredClone(asteroidProfile);
  pack.dimensions[0].materials.push(structuredClone(pack.dimensions[0].materials[0]));
  const api=createProspectingProvider(profile,ids,{asteroidProfile:pack,now:()=>0});
  const poi=createAsteroidProvider(structureProfile,{resourceProfile:pack,now:()=>0});
  const config={overworldGenerator:'rwg-alpha',oreGenerator:'gt-2.9',oreTerrainCheck:false};
  for (const [x,z,peak,large,small] of [
    [-2036,1037,82,'54c5c71f53d0b8b20587c767c4af4f8759afb9481fe45907d4daa108419c862b',
      'f953b09b0bb9f0066d5ed2d4803d9f3a9e8eb0567694197a02bd94ceab61e268'],
    [-1093,1399,71,'8df3c2d0304346244abfab2f5e3ede0a9c7b6b7022d2e2133102d2739f202ce4',
      'd00fbff5128b21518255df58cdf6286183d8aade9831bd9fdf76a33352284767'],
    [1982,-1938,79,'b004c470ee52b2f1c2a85ea62f3ef68bb3bd2f6ba115c8b7476ea530ab007856',
      '825d2e18623c330937de3eb9c3d9ce89a9f5cf3c15546cff0c956c16ee0cbdd5'],
  ]) {
    const q={...query('end',config),bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}};
    const check=await api.verifyOrePoint(q);
    assert.equal(check.basis,'endAsteroid');
    assert.deepEqual(check.options,await api.predictResources(q));
    const a=check.asteroid,rows=[[],[]],n=a.materials.length;
    assert.equal(a.peakY,peak);
    let i=0;
    for(let y=a.minY;y<=a.maxY;y++)for(let z=a.minZ;z<=a.maxZ;z++)for(let x=a.minX;x<=a.maxX;x++) {
      const slot=a.blocks[i++]-2;
      if(slot>=0)rows[Math.floor(slot/n)].push([x,y,z,a.materials[slot%n].id].join(' '));
    }
    assert.deepEqual(rows.map(hash),[large,small]);
    assert.deepEqual([a,a.small].map(g=>g.materials.reduce((s,m)=>s+m.count,0)),rows.map(r=>r.length));
    const kind=asteroidKinds[check.options[0].id.split(':')[1]];
    if(kind)assert.deepEqual((await poi.verifyStructurePoint({...q,verifyStructure:{kind}})).asteroid,a);
    assert.equal(await resources.verifyOrePoint(q),undefined); // Incomplete stone registry.
  }
});

test('explicit ore version takes precedence over terrain in both End layers and ordinary veins',async()=>{
  const structures=createAsteroidProvider(structureProfile,{resourceProfile:asteroidProfile,now:()=>0});
  for (const [config,oreGenerator] of [[alpha,'gt-2.8.4'],[smooth,'gt-2.9']]) {
    const mixed={...config,oreGenerator,overworldGenerator:config===alpha?'rwg2-smooth-291':'rwg-alpha'};
    for (const dimension of ['overworld','nether','twilight','end']) {
      const sub=c=>({...query(dimension,c),bounds:{minX:-1250,minZ:-1650,maxX:-950,maxZ:-1300}});
      assert.deepEqual(await resources.predictResources(sub(mixed)),await resources.predictResources(sub(config)));
      if(dimension==='end')
        assert.deepEqual(await structures.predictStructures(sub(mixed)),await structures.predictStructures(sub(config)));
      else assert.equal(supportsOreTerrain(dimension,mixed),oreGenerator==='gt-2.9' && dimension!=='overworld');
    }
  }
});

test('custom ore weights remain authoritative under Alpha',async()=>{
  const custom=structuredClone(profile);
  const entries=custom.dimensions.find(d=>d.id===0).ores;
  for (const entry of entries) entry.weight=entry===entries[0]?1:0;
  const api=createProspectingProvider(custom,ids);
  const values=await api.predictResources({...query('overworld'),bounds:{minX:-128,minZ:-128,maxX:128,maxZ:128}});
  assert.ok(values.length && values.every(v=>v.id===entries[0].generation.id));
});
