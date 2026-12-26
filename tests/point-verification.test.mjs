import test from 'node:test';
import assert from 'node:assert/strict';
import {rankPointOutcomes,verifyMapPoint} from '../dist/engine/point-verification.js';
import {createProspectingProvider} from '../dist/engine/prospecting.js';
import {verifyOreOrders} from '../dist/engine/ore-verification.js';
import {biomeRegistry} from '../dist/engine/catalog.js';
import {netherOreLayers} from '../dist/data/nether-ore-heights.js';
import {twilightOreLayers} from '../dist/data/twilight-ore-heights.js';
import {oreHeightLayers} from '../dist/data/overworld-ore-heights.js';
import {readFile} from 'node:fs/promises';
import {createProvider as createModernTerrain} from '../dist/packs/rwg2-209/factory.js';

function resourceProvider(dimension,id,layers) {
  const ores=Object.fromEntries(layers.map(l=>[l.id,{id:l.id,name:l.id,materials:'',color:'#abcdef',
    minY:l.profileMin??Math.max(0,l.minY-6),maxY:l.profileMax??l.maxY-6}]));
  return createProspectingProvider({schemaVersion:1,orePattern:'EQUAL_SPACING',ores,
    dimensions:[{id,oreChance:100,ores:layers.map(l=>({weight:l.weight,display:l.id}))}]},{[dimension]:id});
}
const pointQuery=(dimension,seed,x,z)=>({dimension,seed,mode:'ORES',bounds:{minX:x,minZ:z,maxX:x+1,maxZ:z+1}});

test('rank distinct outcomes by frequency before limiting to five, retaining no-generation and different positions',()=>{
  const p=x=>({kind:'STRONGHOLD',x,z:4});
  const result=rankPointOutcomes([p(1),p(2),p(3),p(4),p(5),p(6),null,null,p(5),p(5),p(6)]);
  assert.deepEqual(result,[p(5),p(6),null,p(1),p(2)]);
});
test('Twilight fixed terrain retains two confirmed outcomes, without turning an unresolved trial into no-generation',async()=>{
  const p=resourceProvider('twilight',7,twilightOreLayers),q=pointQuery('twilight','3310148732949477122',-24,120);
  const r=await p.verifyOrePoint(q,{getBiomeProvider:()=>({defaultOreMap:true})});
  assert.equal(r.basis,'observedPartial');
  assert.deepEqual(r.options.map(m=>[m.id,m.x,m.z]),[['ore.mix.tfgalena',-24,120],['ore.mix.olivine',-24,120]]);
  assert.equal(await p.verifyOrePoint(q,{getBiomeProvider:()=>({defaultOreMap:false})}),undefined);
});
test('a confirmed no-generation outcome and a generated ore are ranked together',async()=>{
  const p=resourceProvider('overworld',0,oreHeightLayers);
  const engine=await import('../dist/packs/rwg2-209/selection.js');
  const profile=JSON.parse(await readFile(new URL('../dist/packs/rwg2-209/profile.json',import.meta.url)));
  const stock=createModernTerrain(engine,profile);
  const q=pointQuery('overworld','3310148732949477122',1080,-1128);
  const result=await p.verifyOrePoint(q,{getBiomeProvider:()=>stock});
  assert.equal(result.basis,'observed');
  assert.deepEqual(result.options.map(m=>m?.id??null),['ore.mix.gold',null]);
  const incomplete=createModernTerrain({},profile);
  assert.equal((await p.verifyOrePoint(q,{getBiomeProvider:()=>incomplete})).basis,'oreFirstDraw');
});
test('observed point results are reserved for the matching captured ore registry',async()=>{
  const ores=Object.fromEntries(oreHeightLayers.map(l=>[l.id,{id:l.id,name:l.id,materials:'',color:'#abcdef',minY:1,maxY:2}]));
  const candidates=oreHeightLayers.map(({weight,...generation})=>({weight,display:generation.id,generation}));
  const input={schemaVersion:1,orePattern:'EQUAL_SPACING',ores,dimensions:[{id:0,oreChance:100,ores:candidates}]};
  const request=pointQuery('overworld','3310148732949477122',1080,-1128);
  const context={getBiomeProvider:()=>({defaultOreMap:true,oreHostProbe:()=>({rocks:(_x,_z,lo,hi)=>hi-lo+1})})};
  const observed=await createProspectingProvider(input,{overworld:0}).verifyOrePoint(request,context);
  assert.deepEqual([observed.basis,observed.options.map(m=>m?.id??null)],['observed',['ore.mix.gold',null]]);
  candidates[0].generation.density++;
  const custom=await createProspectingProvider(input,{overworld:0}).verifyOrePoint(request,context);
  assert.deepEqual([custom.basis,custom.options.map(m=>m.id)],['terrain',['ore.mix.lignite']]);
});
test('custom Overworld terrain owns the 25 trials, and unavailable terrain returns only the first draw',async()=>{
  const p=resourceProvider('overworld',0,oreHeightLayers),q=pointQuery('overworld','3310148732949477122',1080,-1128);
  let probes=0;
  const high={oreHostProbe() {probes++;return {rocks:(_x,_z,lo,hi)=>hi-lo+1};}};
  const result=await p.verifyOrePoint(q,{getBiomeProvider:()=>high});
  assert.equal(probes,1);
  assert.deepEqual([result.basis,result.options.map(m=>m?.id)],['terrain',['ore.mix.lignite']]);
  for(const getBiomeProvider of [undefined,()=>null,()=>({}),()=>({oreHostProbe(){throw Error('offline');}})]) {
    const first=await p.verifyOrePoint(q,{getBiomeProvider});
    assert.deepEqual([first.basis,first.options.map(m=>m?.id)],['oreFirstDraw',['ore.mix.lignite']]);
  }
  const controller=new AbortController();
  await assert.rejects(p.verifyOrePoint(q,{signal:controller.signal,getBiomeProvider:async()=>{controller.abort();return high;}}),/CANCELLED/);
  assert.equal(probes,1);
});
test('the Nether map selects the observed sulfur while first-chunk verification retains the alternative',async()=>{
  const p=resourceProvider('nether',-1,netherOreLayers),q=pointQuery('nether','-768280173594230661',14088,23208);
  const [marker]=await p.predictResources(q);
  assert.equal(marker.id,'ore.mix.sulfur');
  const outcome=await p.verifyOrePoint(q);
  assert.equal(outcome.basis,'terrain');
  assert.deepEqual(outcome.options.map(m=>m.id),['ore.mix.sulfur','ore.mix.tetrahedrite']);
  await assert.rejects(p.verifyOrePoint(q,{signal:AbortSignal.abort()}),/CANCELLED/);
});
test('Nether verification samples every first-chunk biome once before ranking outcomes',async()=>{
  const p=resourceProvider('nether',-1,netherOreLayers),q=pointQuery('nether','-768280173594230661',12312,-21240);
  const palette=['Visceral Heap','Phantasmagoric Inferno'].map((en,i)=>
    biomeRegistry.register({key:'test:nether_surface_'+i,color:'#888888',en,zh:en}).index);
  const raster=['00011','00111','00111','00011','00001'].join('');
  let calls=0;
  const provider={sampleBiomes(g) {
    calls++;
    assert.deepEqual([g.seed,g.x,g.z,g.step,g.width,g.height],[q.seed,12279,-21271,16,5,5]);
    return Uint16Array.from(raster,i=>palette[Number(i)]);
  }};
  const result=await p.verifyOrePoint(q,{getBiomeProvider:()=>provider});
  assert.equal(calls,1);
  assert.deepEqual(result.options.map(m=>m.id),['ore.mix.sulfur','ore.mix.redstone','ore.mix.netherquartz']);
  const fallback=await p.verifyOrePoint(q);
  assert.equal(fallback.options[0].id,'ore.mix.redstone');
  const failed=await p.verifyOrePoint(q,{getBiomeProvider:()=>({sampleBiomes(){throw Error('pack unavailable');}})});
  assert.deepEqual(failed,fallback);
});
test('Nether cave verification recovers the observed copper alternative at the iron map marker',async()=>{
  const p=resourceProvider('nether',-1,netherOreLayers);
  const q=pointQuery('nether','3310148732949477122',3480,-4200);
  const [undergarden,sands]=['Undergarden','Corrupted Sands'].map((en,i)=>
    biomeRegistry.register({key:'test:nether_cave_'+i,color:'#888888',en,zh:en}).index);
  const grid=new Uint16Array(25).fill(undergarden);
  grid[14]=grid[24]=sands;
  const result=await p.verifyOrePoint(q,{getBiomeProvider:()=>({sampleBiomes:()=>grid})});
  assert.deepEqual(result.options.map(m=>m.id),['ore.mix.iron','ore.mix.copper']);
  assert.deepEqual((await p.predictResources(q)).map(m=>m.id),['ore.mix.iron']);
});
test('Nether placement replay adds the observed sulfur after redstone without sampling the biome grid again',async()=>{
  const p=resourceProvider('nether',-1,netherOreLayers);
  const q=pointQuery('nether','6974774083127222200',27480,-35112);
  const palette=['Corrupted Sands','Boneyard','Phantasmagoric Inferno'].map((en,i)=>
    biomeRegistry.register({key:'test:overlap_sulfur_'+i,color:'#888888',en,zh:en}).index);
  const grid=Uint16Array.from('0000000000010001112211222',i=>palette[Number(i)]);
  let samples=0;
  const result=await p.verifyOrePoint(q,{getBiomeProvider:()=>({sampleBiomes(){samples++;return grid;}})});
  assert.equal(samples,1);
  assert.deepEqual(result.options.map(m=>m.id),['ore.mix.redstone','ore.mix.sulfur']);
  assert.equal(result.supplementalCount,1);
});
test('small Nether overlaps preserve the existing order and only fill vacant slots',async()=>{
  const p=resourceProvider('nether',-1,netherOreLayers),seed='6974774083127222200';
  // Replay on its own puts redstone first at the first site and drops tetrahedrite at the second.
  for(const [x,z,expected,extra] of [
    [-15816,41016,['tetrahedrite','redstone'],0],
    [25320,-23784,['copper','redstone','sulfur','tetrahedrite','quartz'],1],
    [30072,14808,['manganese','iron','copper','saltpeterelectrotine','quartz'],0],
  ]) {
    const result=await p.verifyOrePoint(pointQuery('nether',seed,x,z));
    assert.deepEqual(result.options.map(m=>m.id),expected.map(name=>'ore.mix.'+name));
    assert.equal(result.supplementalCount??0,extra);
  }
});
test('an intersecting Nether draw still uses base rock when the cave removed its only block',async()=>{
  // At (6343, -2823) only Y=47 was rock in Y=39..47, and the native cave removed it.
  // Make just that column intersect. The other 24 first chunks reject this draw.
  const q=pointQuery('nether','-768280173594230661',6344,-2824);
  const hell=biomeRegistry.register({key:'test:cave_overlap_hell',color:'#888888',en:'Hell',zh:'Hell'}).index;
  const marker={kind:'ORE_VEIN',id:'test-vein',x:q.bounds.minX,z:q.bounds.minZ};
  const result=await verifyOreOrders({q,seed:q.seed,x:marker.x,z:marker.z,
    candidate:()=>({west:6343,east:6344,north:-2823,south:-2822,base:40,marker}),
    getBiomeProvider:()=>({sampleBiomes:()=>new Uint16Array(25).fill(hell)}),yieldTask:async()=>{}});
  assert.deepEqual(result.options,[null,marker]);
});
test('structure verification only attributes shifted dungeons to the same population chunk',async()=>{
  const marker={kind:'VANILLA_SPAWNER_DUNGEON',subtype:'34',x:-8,z:-1};
  const shifted={...marker,subtype:'23',x:5,z:6},other={...marker,x:8,z:-1};
  const q={dimension:'overworld',seed:'3'};
  const result=await verifyMapPoint(async (action,query)=>{
    assert.equal(query.structureGroup,'dungeons');
    assert.deepEqual(query.bounds,{minX:-8,minZ:-8,maxX:8,maxZ:8});
    return [other,shifted];
  },q,marker,'STRUCTURE');
  assert.deepEqual(result.options,[shifted]);
  assert.deepEqual((await verifyMapPoint(async()=>[other],q,marker,'STRUCTURE')).options,[null]);
  assert.equal(await verifyMapPoint(async()=>null,q,marker,'STRUCTURE'),null);
});
test('a saved spawn can correct a position while an unavailable surface replay stays unknown',async()=>{
  const marker={kind:'WORLD_SPAWN',x:0,z:0},q={dimension:'overworld',seed:'1'};
  const saved={...marker,x:25,z:-4,y:69,status:'RECORDED'};
  assert.deepEqual(await verifyMapPoint(async()=>saved,q,marker,'STRUCTURE'),{basis:'saved',options:[saved]});
  assert.equal(await verifyMapPoint(async()=>({status:'UNAVAILABLE'}),q,marker,'STRUCTURE'),null);
});

test('structure verification targets the displayed subtype and keeps its parent generator enabled across dimensions',async()=>{
  for(const [dimension,kind,subtype,key] of [
    ['overworld','LOOTGAMES_DUNGEON','RWG2_RIVER_CHAMBER','RWG2_RIVER_CHAMBER_GAME'],
    ['twilight','TWILIGHT_FEATURE','LICH_TOWER','TWILIGHT_LICH_TOWER'],
    ['nether','NETHER_FORTRESS','','NETHER_FORTRESS'],['mars','MARS_DUNGEON','','MARS_DUNGEON'],
    ['end','HEE_BIOME_ISLAND','INFESTED_FOREST','HEE_BIOME_ISLAND'],
    ['asteroids','HOLLOW_ASTEROID','','HOLLOW_ASTEROID'],
  ]) {
    const pin={kind,subtype,x:-8,z:24},other={...pin,subtype:'OTHER'};
    const ask=async(_action,q)=>{
      assert.deepEqual(q.verifyStructure,{kind,subtype});
      assert.ok(!q.excludedKinds.includes(key) && !q.excludedKinds.includes(kind));
      assert.ok(q.excludedKinds.includes('WORLD_SPAWN'));
      return [other,pin];
    };
    assert.deepEqual((await verifyMapPoint(ask,{dimension,seed:'2'},pin,'STRUCTURE')).options,[pin]);
    assert.deepEqual((await verifyMapPoint(async()=>[other],{dimension,seed:'2'},pin,'STRUCTURE')).options,[null]);
  }
});
