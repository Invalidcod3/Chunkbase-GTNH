import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createBiomeSearch, vegetationMatches, selectSearchResults} from '../dist/biome-search.js';
import {vegetation, biomeMetadata} from '../dist/data/vegetation-catalog.js';
import {BiomeSelection} from '../dist/biome-selection.js';
import {vegetationIcons} from '../dist/assets/vegetation/catalog.js';
import {createHash} from 'node:crypto';
import {createBiomeSearchUI} from '../dist/biome-search-ui.js';

const registry = JSON.parse(await readFile(new URL('../dist/packs/registry.json', import.meta.url)));
const biomes = registry.packs[0].biomes;
const index = createBiomeSearch(biomes, 'overworld', 'rwg2-smooth');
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
  assert.equal(createBiomeSearch(biomes,'moon','rwg2-smooth').search('橡胶树').keys.size, 0);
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
