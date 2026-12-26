import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createBiomeSearch, createVegetationCatalog, selectSearchResults} from '../dist/biome-search.js';
import * as data from '../dist/data/vegetation-catalog.js';
import {BiomeSelection} from '../dist/biome-selection.js';
import {vegetationIcons} from '../dist/assets/vegetation/catalog.js';
import {createHash} from 'node:crypto';
import {createBiomeSearchUI} from '../dist/biome-search-ui.js';

const registry = JSON.parse(await readFile(new URL('../dist/packs/registry.json', import.meta.url)));
const biomes = registry.packs[0].biomes;
const {vegetation,biomeMetadata} = data;
const catalog = createVegetationCatalog(data);
const vegetationMatches = (entry,biome,dimension,generator) =>
  catalog.candidates([biome],dimension,generator)(entry).length === 1;
const index = createBiomeSearch(biomes, 'overworld', 'rwg2-smooth');
index.addVegetation(catalog);
const plant = id => vegetation.find(v=>v.id === id);
const match = (id, name, tags, generator = 'rwg2-smooth', dimension = 'overworld') =>
  vegetationMatches(plant(id), {en:name, tags}, dimension, generator);

test('a closed search keeps filtering without creating any suggestion images', () => {
  const input={value:'',setAttribute(){},removeAttribute(){}};
  const popup={hidden:true,setAttribute(){},replaceChildren(){}};
  let visibleKeys;
  const ui=createBiomeSearchUI({input,popup,status:{},onFilter:keys=>{visibleKeys=keys;}});
  ui.sync(index,'zh','overworld');
  assert.equal(visibleKeys.size,biomes.length);
  assert.equal(popup.hidden,true);
});

test('an early select-all follows the submitted query without reopening a blurred popup',async()=>{
  const input={value:'ic2 rubber',setAttribute(){},removeAttribute(){}};
  const popup={hidden:true,setAttribute(){},replaceChildren(){assert.fail('opened after blur');}};
  const ui=createBiomeSearchUI({input,popup,status:{},onFilter(){}});
  const basic=createBiomeSearch(biomes,'overworld','rwg2-smooth');
  ui.sync(basic,'zh','overworld');
  input.onblur();
  assert.equal(ui.keys.size,0);
  const done=Promise.withResolvers();
  ui.applyFilter(done.resolve);
  assert.deepEqual(await done.promise,index.search(input.value).keys);
  assert.equal(popup.hidden,true);
  assert.ok(ui.keys.size>0);
  ui.sync(basic,'en','overworld');
  assert.equal(basic.search(input.value).candidates.length,1);
});

test('visible biomes commit immediately and queued searches keep their own text and order',async()=>{
  const sample=biomes.find(b=>b.en==='Meadow');
  const input={value:sample.key,setAttribute(){},removeAttribute(){}};
  const ready=Promise.withResolvers(), selection=new BiomeSelection();
  const ui=createBiomeSearchUI({input,popup:{setAttribute(){}},status:{},onFilter(keys,loading){if(!loading)ready.resolve();}});
  const basic=createBiomeSearch(biomes,'overworld','rwg2-smooth');
  const search=text=>{input.value=text;ui.sync(basic,'zh','overworld');};
  search(sample.key);
  ui.applyFilter(keys=>selectSearchResults(selection,keys,true));
  assert.ok(selection.isSelected(sample.key),'the visible row must not wait for plants');
  search('ic2 rubber');
  ui.applyFilter(keys=>selectSearchResults(selection,keys,true));
  search(sample.key);
  ui.applyFilter(keys=>selectSearchResults(selection,keys,false));
  search('no-such-plant');
  await ready.promise;
  const expected=index.search('ic2 rubber').keys;
  expected.delete(sample.key);
  assert.deepEqual(selection.exceptions,expected);
  assert.equal(ui.keys.size,0);
});

test('a failed catalog can be retried without losing an earlier submission or undoing a cancellation',async()=>{
  for(const cancel of [false,true]){
    const basic=createBiomeSearch(biomes,'overworld','rwg2-smooth');
    const failed=Promise.withResolvers(), retried=Promise.withResolvers();
    const input={value:'ic2 rubber',setAttribute(){},removeAttribute(){}};
    const popup={setAttribute(){},replaceChildren(){}};
    let attempts=0,selected;
    const ui=createBiomeSearchUI({input,popup,status:{},onFilter(keys,loading){
      if(!loading)(attempts===1?failed:retried).resolve();
    }});
    ui.sync({search:basic.search,addVegetation(catalog){
      if(++attempts===1)throw Error('temporary failure');
      basic.addVegetation(catalog);
    }},'zh','overworld');
    ui.applyFilter(keys=>{selected=keys;});
    await failed.promise;
    if(cancel)ui.cancelFilter();
    input.onfocus();input.onblur();
    await retried.promise;
    assert.deepEqual(selected,cancel?undefined:index.search(input.value).keys);
  }
});

test('blur keeps a confirmed keyboard choice but not navigation alone, Escape or a different world',async()=>{
  for(const action of ['confirm','move','escape','scope','manual','type','highlight']){
    const input={value:'ic2 rubber',setAttribute(){},removeAttribute(){}};
    const popup={children:[],setAttribute(){},replaceChildren(...rows){assert.equal(rows.length,0);}};
    const chosen=[], ready=Promise.withResolvers();
    const ui=createBiomeSearchUI({input,popup,status:{},onChoose:(entry,highlight)=>chosen.push([entry.id,highlight]),
      onFilter(keys,loading){if(!loading)ready.resolve();}});
    ui.sync(createBiomeSearch(biomes,'overworld','rwg2-smooth'),'zh','overworld');
    const press=key=>input.onkeydown({key,preventDefault(){},stopPropagation(){}});
    input.onfocus();
    press('ArrowDown');
    if(action!=='move')press('Enter');
    if(action==='escape')press('Escape');
    if(action==='scope')ui.sync(createBiomeSearch(biomes,'moon','rwg2-smooth'),'zh','moon');
    if(action==='manual')ui.cancelFilter();
    if(action==='highlight')ui.keepHighlightSetting();
    if(action==='type'){input.value='no-such-plant';input.oninput();}
    input.onblur();
    await ready.promise;
    assert.equal(popup.hidden,true);
    assert.deepEqual(chosen,['confirm','type','highlight'].includes(action)
      ? [[index.search('ic2 rubber').candidates[0].id,action!=='highlight']]:[],action);
    if(action==='confirm')assert.equal(input.value,'橡胶树');
    if(action==='type')assert.equal(input.value,'no-such-plant');
  }
});

test('a delayed bulk choice cannot change another dimension or override a manual edit',async()=>{
  for(const cancel of ['dimension','manual']){
    const input={value:'ic2 rubber',setAttribute(){},removeAttribute(){}};
    const popup={hidden:true,setAttribute(){}};
    const ready=Promise.withResolvers();
    const ui=createBiomeSearchUI({input,popup,status:{},onFilter(keys,loading){if(!loading)ready.resolve();}});
    ui.sync(createBiomeSearch(biomes,'overworld','rwg2-smooth'),'zh','overworld');
    let calls=0;
    ui.applyFilter(()=>calls++);
    if(cancel==='manual')ui.cancelFilter();
    else ui.sync(createBiomeSearch(biomes,'moon','rwg2-smooth'),'zh','moon');
    await ready.promise;
    assert.equal(calls,0);
    assert.equal(popup.hidden,true);
    assert.equal(ui.keys.size,cancel==='dimension'?0:index.search(input.value).keys.size);
  }
});

test('Chinese, English, mixed case, fullwidth and mod-qualified plant searches share results', () => {
  const chinese = index.search('橡胶树'), english = index.search('  RUBBER tree  ');
  assert.ok(chinese.keys.size > 0);
  assert.deepEqual(chinese.keys, english.keys);
  assert.deepEqual(chinese.keys, index.search('ＲＵＢＢＥＲ').keys);
  assert.deepEqual(chinese.keys, index.search('ic2 rubber').keys);
  assert.equal(index.search('definitely-no-such-plant').keys.size, 0);
  assert.equal(index.search('').keys.size, biomes.length);
});

test('biome names and namespace keys remain searchable, and exact candidates isolate same-name plants', () => {
  const sample = biomes.find(b=>b.en === 'Meadow');
  assert.ok(index.search('meadow').keys.has(sample.key));
  assert.deepEqual([...index.search(sample.key).keys], [sample.key]);
  assert.ok(index.search('cherry').candidates.filter(c=>c.kind === 'vegetation').length > 1);
  const chosen = index.search('cherry', {id:'etfuturum:cherry', kind:'vegetation'});
  assert.deepEqual(chosen.keys, new Set(biomes.filter(b=>vegetationMatches(plant('etfuturum:cherry'), b, 'overworld', 'rwg2-smooth')).map(b=>b.key)));
  assert.equal(chosen.selection.mod, 'Et Futurum Requiem');
});

test('garden and fruit rules preserve negations and nested alternatives', () => {
  assert.equal(match('harvestcraft:watergarden','Cold River',['RIVER','COLD']), false);
  assert.equal(match('harvestcraft:watergarden','Wet River',['RIVER','HOT','WET']), true);
  assert.equal(match('harvestcraft:mushroomgarden','Wetland',['WET','COLD','MOUNTAIN']), true);
  assert.equal(match('harvestcraft:mushroomgarden','Wetland',['WET','DEAD']), false);
  assert.equal(match('harvestcraft:coconut','Cold Ocean',['OCEAN','COLD']), true);
  assert.equal(match('harvestcraft:maple','Cold Forest',['FOREST','CONIFEROUS','COLD']), false);
  assert.equal(match('harvestcraft:olive','Meadow',['FOREST']), false);
  assert.equal(match('natura:maple','Woodland',['FOREST']), false);
});

test('Alpha and RWG2 pools, dimension rules and unsupported dimensions stay isolated', () => {
  assert.equal(match('minecraft:flower:4','Flower Field',['PLAINS']), true);
  assert.equal(match('minecraft:flower:4','Flower Field',['PLAINS'],'rwg-alpha'), false);
  assert.equal(match('bop:flowers:3','Mystic Grove',['MAGICAL','FOREST'],'rwg-alpha'), true);
  assert.equal(match('bop:flowers:3','Mystic Grove',['MAGICAL','FOREST']), false);
  assert.equal(match('botania:mystical_flowers','Magical Forest',['MAGICAL']), false);
  assert.equal(match('botania:mystical_flowers','Magical Forest',undefined,'rwg2-smooth','ross128b'), true);
  assert.equal(match('harvestcraft:apple','Twilight Forest',['FOREST'],'rwg-alpha','twilight'), true);
  assert.equal(match('harvestcraft:apple','Twilight Forest',['FOREST'],'rwg-alpha','moon'), false);
  assert.equal(match('harvestcraft:apple','Meadow',['FOREST'],'unknown'), false);
  const moon=createBiomeSearch(biomes,'moon','rwg2-smooth');
  moon.addVegetation(catalog);
  assert.equal(moon.search('橡胶树').keys.size, 0);
  assert.equal(match('minecraft:flower:4','Flower Field',['PLAINS'],'rwg2-smooth-291'),true);
});

test('same-name Oasis uses captured instance tags; ambiguous or unknown tags are never guessed', () => {
  const oasis = id => ({en:'Oasis', legacy:[{id, dimension:'overworld'}]});
  assert.equal(vegetationMatches(plant('harvestcraft:desertgarden'),oasis(88),'overworld','rwg-alpha'), true);
  assert.equal(vegetationMatches(plant('harvestcraft:desertgarden'),oasis(323),'overworld','rwg2-smooth'), false);
  assert.equal(vegetationMatches(plant('harvestcraft:desertgarden'),oasis(999),'overworld','rwg2-smooth'), false);
  assert.equal(vegetationMatches(plant('harvestcraft:desertgarden'),{en:'Oasis',legacy:[{id:88,dimension:'moon'}]},'overworld','rwg2-smooth'), false);
});

test('imported data keeps unique plants, sourced rules and the current registered biome metadata', async () => {
  assert.equal(vegetation.length, 150);
  assert.equal(new Set(vegetation.map(v=>v.id)).size, vegetation.length);
  assert.ok(vegetation.every(v=>v.name && v.zhName && v.rules.every(r=>r.source)));
  const profile = JSON.parse(await readFile(new URL('../dist/packs/rwg2/profile.json',import.meta.url)));
  for (const b of biomes) {
    const id = b.legacy[0].id;
    assert.equal(biomeMetadata[id].name, b.en);
    assert.deepEqual(biomeMetadata[id].tags, profile.surface.biomes[id].tags);
  }
});

test('select all/none in search results preserves hidden selections and handles empty matches', () => {
  for (const initial of [true,false]) {
    const selection = new BiomeSelection(); selection.selectAll(initial);
    selectSearchResults(selection, ['visible:a','visible:b'], !initial);
    assert.equal(selection.isSelected('hidden:c'), initial);
    assert.equal(selection.isSelected('visible:a'), !initial);
    selectSearchResults(selection, [], initial);
    assert.equal(selection.isSelected('visible:a'), !initial);
    selectSearchResults(selection, ['visible:a','visible:b'], initial);
    assert.equal(selection.isSelected('visible:a'), initial);
  }
});

test('every tree, flower and garden has a PNG texture with recorded provenance and unchanged bytes', async () => {
  const sources = JSON.parse(await readFile(new URL('../dist/assets/vegetation/sources.json', import.meta.url)));
  const trees = vegetation.filter(v=>v.category.includes('ree'));
  assert.equal(trees.length, 91);
  assert.equal(Object.keys(vegetationIcons).length, vegetation.length);
  for (const entry of vegetation) {
    const file = vegetationIcons[entry.id];
    assert.ok(file, entry.id);
    const png = await readFile(new URL('../dist/assets/vegetation/' + file, import.meta.url));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(createHash('sha256').update(png).digest('hex'),sources[file].sha256);
  }
});
