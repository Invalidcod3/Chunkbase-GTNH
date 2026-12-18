import test from 'node:test';
import assert from 'node:assert/strict';
import {recoverRegistryView,viewPreferenceStore,writePreferences} from '../dist/preferences.js';
import {validateConfig} from '../dist/engine/config.js';
import {recentViews,rememberView} from '../dist/view-history.js';

const build={schemaVersion:1,type:'calibrated-static',environmentId:'instance-A'};
const packs=[{id:'local-rwg-calibrated',environmentId:'instance-A'},
  {id:'rwg2-smooth-2.0.6',environmentId:'engine-206'},
  {id:'rwg2-smooth-2.0.9',environmentId:'engine-209'}];
const config=validateConfig({schemaVersion:2});
const setup=(changes={})=>viewPreferenceStore({directory:'/map/',build,packs,config,...changes});
const dims=['end','overworld'];
const saved={seed:'-9223372036854775808',dimension:'end',markerMode:'ORES',x:-321,z:812,level:-8,
  filtered:['VILLAGE'],biomeSelection:{enabled:true,defaultSelected:true,exceptions:['minecraft:plains']},
  resourceFilter:{id:'iron',text:'',minimum:11,minY:8,maxY:70,excludedIds:['copper']},
  flags:{showBiomes:true,showStructures:false,grid:true,inertia:false,smooth:true},
  config:validateConfig({...config,overworldGenerator:'rwg-alpha',chaosSeparation:19000})};
function storage(){
  const entries=new Map();
  return {getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),
    get length(){return entries.size;},key:i=>Array.from(entries.keys())[i]??null};
}
const v1=(providers,defaults)=>'amidst-view-v1:'+JSON.stringify(providers.map(p=>[p.id,p.environmentId||p.url]))+':'+JSON.stringify(defaults);

const nativeView={seed:'5',dimension:'overworld',markerMode:'STRUCTURE',x:1900,z:0,level:0,
  filtered:['VANILLA_SPAWNER_DUNGEON'],biomeSelection:{enabled:false,defaultSelected:false,exceptions:[]},
  resourceFilter:{id:'',text:'',minimum:0,minY:0,maxY:255,excludedIds:[]},
  flags:{showBiomes:true,showStructures:true,grid:false,inertia:true,smooth:false},config};

test('a native display edit does not replace the saved world, imported file or layer preferences',()=>{
  const stored={...saved,importedConfig:true,flags:{...saved.flags,grid:false}};
  const current=structuredClone(nativeView);
  current.flags.grid=true;
  const merged=recoverRegistryView(stored,nativeView,current);
  assert.deepEqual(merged,{...saved,importedConfig:true});
  assert.equal(stored.flags.grid,false);
  assert.deepEqual(recoverRegistryView(stored,nativeView,nativeView),stored);
});

test('registry recovery combines local navigation and settings with untouched saved fields',()=>{
  const current=structuredClone(nativeView);
  Object.assign(current,{seed:'-17',dimension:'moon',x:-700,markerMode:'FLUID'});
  Object.assign(current.config,{oreGenerator:'gt-2.8.4',oreTerrainCheck:false});
  current.filtered=['MINESHAFT'];
  current.biomeSelection.enabled=true;
  current.resourceFilter.minY=100;
  const stored={...saved,filtered:[...saved.filtered,'VANILLA_SPAWNER_DUNGEON'],
    biomeSelection:{...saved.biomeSelection,enabled:false}};
  const merged=recoverRegistryView(stored,nativeView,current);
  assert.deepEqual(merged,{...saved,seed:'-17',dimension:'moon',markerMode:'FLUID',x:-700,z:0,level:0,
    config:{...saved.config,oreGenerator:'gt-2.8.4',oreTerrainCheck:false},
    filtered:['VILLAGE','MINESHAFT'],
    resourceFilter:{...saved.resourceFilter,minY:100,maxY:255,id:'',excludedIds:[]}});
});

test('an explicit environment import during an outage replaces the complete saved configuration',()=>{
  const imported=validateConfig({schemaVersion:2,dimensionIds:{moon:55},mineshaftFastRandom:false});
  const current={...nativeView,config:imported,importedConfig:true};
  assert.deepEqual(recoverRegistryView(saved,nativeView,current),{...saved,config:imported,importedConfig:true});
});

test('v2 survives reordered and added providers and new defaults, while isolating installations and environments',()=>{
  const s=storage(),store=setup();
  writePreferences(s,store.key,saved);
  const updated=setup({packs:[...packs].reverse().concat({id:'new',environmentId:'B'}),config:{...config,chaosEnabled:false}});
  assert.deepEqual(updated.read(s,dims),{value:{version:1,...saved},migrated:false});
  for(const other of [setup({directory:'/second/'}),setup({build:{...build,environmentId:'B'}}),setup({build:{schemaVersion:1,type:'native-static'}})])
    assert.equal(other.read(s,dims),null);
});

test('the exact legacy key wins, migration leaves v1 intact, and the next visit prefers v2',()=>{
  const s=storage(),store=setup();
  writePreferences(s,v1(packs.slice(0,-1),{...config,overworldGenerator:'rwg2-smooth'}),{...saved,seed:'7'});
  assert.equal(store.read(s,dims).value.seed,'7');
  writePreferences(s,v1(packs,config),saved);
  const migrated=store.read(s,dims);
  assert.deepEqual(migrated,{value:{version:1,...saved},migrated:true});
  writePreferences(s,store.key,{...migrated.value,seed:'9007199254740993'});
  assert.equal(store.read(s,dims).value.seed,'9007199254740993');
  assert.equal(JSON.parse(s.getItem(v1(packs,config))).seed,saved.seed);
});

test('legacy discovery requires an identifiable environment and an unambiguous valid view',()=>{
  const s=storage(),store=setup(),older=packs.slice(0,1);
  const legacy=(providers,spacing)=>v1(providers,{...config,chaosSeparation:spacing});
  writePreferences(s,legacy([{id:older[0].id,environmentId:'another'},packs[1]],20000),saved);
  s.setItem('amidst-view-v1:malformed','{');
  s.setItem(legacy(older,23000),'{');
  assert.equal(store.read(s,dims),null);
  writePreferences(s,legacy(older,20000),saved);
  assert.equal(store.read(s,dims).value.seed,saved.seed);
  writePreferences(s,legacy(older,22000),{...saved,seed:'1'});
  assert.equal(store.read(s,dims),null);
  assert.equal(setup({build:undefined}).read(s,dims),null);
});

test('native pre-generator views migrate using their original defaults, without claiming calibrated histories',()=>{
  const s=storage(),native={schemaVersion:1,type:'native-static'};
  const {overworldGenerator,oreGenerator,...old}=config;
  writePreferences(s,v1([],old),saved);
  assert.equal(setup({packs:packs.slice(1),build:native}).read(s,dims).value.seed,saved.seed);
  assert.equal(setup().read(s,dims),null);
});

test('the public 0.2.1 capture migrates to the rebuilt release without linking unrelated calibrations',()=>{
  const archived='041af20538180b0c6c3d034f0ce57278aa4502d3f773444f0576e8659aa609f7';
  const rebuilt='c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510';
  const recalibrated='4c3d7e41d9cdfa9dd6c40ec4d04b9728e19e600c5ee56e4e208463acaf2aba4c';
  const release=id=>({packs:[{...packs[0],environmentId:id},...packs.slice(1)],build:{...build,environmentId:id}});
  const s=storage(),old=release(archived),updated=release(rebuilt);
  writePreferences(s,v1(old.packs.slice(0,-1),{...config,overworldGenerator:'rwg2-smooth'}),saved);
  assert.equal(setup(old).key,setup(updated).key);
  assert.equal(setup(updated).key,setup(release(recalibrated)).key);
  assert.equal(setup(updated).key,setup(release('f544f3007a17d8d1e0e25de6a90cb4800511f3bf5f884305ccd1e5609e5ef5fe')).key);
  assert.equal(setup(updated).key,setup(release('21c7dbc073ae721455c32397eb296dc003cfdef3485a4f105799ecc815707782')).key);
  assert.equal(setup(updated).key,setup(release('8f4b9dae96d48f15d4627002da0794db6e5e972b241827b1713030e2326fe49a')).key);
  assert.deepEqual(setup(release(recalibrated)).read(s,dims),{value:{version:1,...saved},migrated:true});
  assert.deepEqual(setup(updated).read(s,dims),{value:{version:1,...saved},migrated:true});
  assert.equal(setup(release('custom-capture')).read(s,dims),null);
  assert.equal(setup({...updated,build:{...updated.build,type:'private-calibrated'}}).read(s,dims),null);
});

test('a code-only recalibration keeps the released and local histories under their own original v2 keys',()=>{
  const profile='f0b0327e3bb4f869ea11a8d0d2b46c4001bdaf7e121b7879dc153d5658dd3c02';
  const current='0a6120a6ec5e82c2d339b71b81cb30ef3204fce83c708db07ce6d7e94907e534';
  const s=storage();
  for(const [type,original,seed] of [
    ['calibrated-static','041af20538180b0c6c3d034f0ce57278aa4502d3f773444f0576e8659aa609f7','-9223372036854775808'],
    ['private-calibrated','3b35e9964f3df86dfbb7bf5068e85a40f13485ce485d0155523bc3b6ffef9bb9','9007199254740993'],
  ]){
    const key='amidst-view-v2:'+JSON.stringify(['/map/',type,original]);
    const view={...saved,seed};
    writePreferences(s,key,view);
    rememberView(s,key,view);
    const next={...build,type,environmentId:current,viewProfileId:profile};
    for(const environmentId of [current,'another-source-revision']){
      const store=setup({build:{...next,environmentId},packs:[{id:'local-rwg-calibrated',environmentId}]});
      assert.equal(store.key,key);
      assert.deepEqual(store.read(s,dims),{value:{version:1,...view},migrated:false});
      assert.deepEqual(recentViews(s,store.key).map(v=>[v.seed,v.x,v.z]),[[seed,view.x,view.z]]);
    }
    for(const other of [setup({build:next,directory:'/second/'}),setup({build:{...next,viewProfileId:undefined}}),
      setup({build:{...next,viewProfileId:'a'.repeat(64)}})]){
      assert.equal(other.read(s,dims),null);
      assert.deepEqual(recentViews(s,other.key),[]);
    }
  }
});

test('retiring a previously registered dimension preserves the view and uses installed IDs for newly available dimensions',()=>{
  const s=storage(),store=setup({config:{...config,dimensionIds:{...config.dimensionIds,moon:77}}});
  const dimensionIds={...config.dimensionIds,retired:951};
  delete dimensionIds.moon;
  writePreferences(s,store.key,{...saved,dimension:'retired',config:{...saved.config,dimensionIds}});
  const {value}=store.read(s,['overworld','moon']);
  assert.equal(value.dimension,'overworld');
  assert.equal(value.seed,saved.seed);
  assert.equal(value.config.dimensionIds.moon,77);
  assert.deepEqual(value.resourceFilter,saved.resourceFilter);
});

test('only the known public fallback recovers missing environment fields, keeping the chosen view',()=>{
  const s=storage(), release={...build,environmentId:'c0feb8185eada0652d0bbc0bcb2078ad40a2d115c01cbc722c447db23e1e5510'};
  const installed=validateConfig({schemaVersion:2,modStructures:{lootGamesEnabled:true,meteoritesEnabled:true},
    biomeColors:{'minecraft:plains':'#abcdef'}});
  const store=setup({build:release,config:installed});
  const fallback={...saved,config:{...config,overworldGenerator:'rwg-alpha',oreTerrainCheck:false}};
  writePreferences(s,store.key,fallback);
  const fixed=store.read(s,dims);
  assert.deepEqual(fixed,{migrated:true,value:{version:1,...fallback,config:{...installed,overworldGenerator:'rwg-alpha',oreTerrainCheck:false}}});
  assert.equal(JSON.parse(s.getItem(store.key)).config.modStructures,undefined,'reading alone never changes storage');
  writePreferences(s,store.key,fixed.value);
  assert.equal(store.read(s,dims).migrated,false);
  for(const change of [
    {importedConfig:true},
    {config:{...config,chaosSeparation:30000}},
    {config:{...config,dimensionIds:{...config.dimensionIds,moon:99}}},
    {config:{...config,biomeColors:{'minecraft:plains':'#123456'}}},
    {config:{...config,mineshaftsEnabled:false}},
    {config:validateConfig({...config,modStructures:{lootGamesEnabled:false}})},
  ]) {
    const value={...fallback,...change};
    writePreferences(s,store.key,value);
    assert.deepEqual(store.read(s,dims),{migrated:false,value:{version:1,...value}});
  }
  for(const custom of [build,{...release,type:'private-calibrated'},undefined]){
    const other=setup({build:custom,config:installed});
    writePreferences(s,other.key,fallback);
    assert.deepEqual(other.read(s,dims),{migrated:false,value:{version:1,...fallback}});
  }
});
