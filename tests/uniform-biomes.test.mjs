import test from 'node:test';
import assert from 'node:assert/strict';
import {createUniformProvider} from '../dist/engine/uniform-provider.js';
import {BiomeRegistry} from '../dist/engine/biome-registry.js';
import {renderDimensionSummary} from '../dist/dimension-summary.js';

test('configured constant biomes preserve registry identity and reject wrong environments, cancellation and invalid bounds',()=>{
  const registry=new BiomeRegistry();
  registry.register({key:'test:space',zh:'Space',en:'Space',color:'#778899'});
  registry.register({key:'test:venus',zh:'Venus',en:'Venus',color:'#8899aa'});
  const profile={dimensions:[{key:'mercury',id:37,uniformBiome:'test:space'},{key:'venus',id:39,uniformBiome:'test:venus'}]};
  const p=createUniformProvider(profile,{registry});profile.dimensions[0].uniformBiome='test:venus';
  const q={seed:'9223372036854775807',dimension:'mercury',x:-513,z:-257,width:4,height:3,step:256};
  assert.deepEqual([...p.sampleBiomes(q)],Array(12).fill(registry.get('test:space').index));
  assert.deepEqual([...p.sampleBiomes({...q,dimension:'venus'})],Array(12).fill(registry.get('test:venus').index));
  const controller=new AbortController();controller.abort();assert.throws(()=>p.sampleBiomes(q,{signal:controller.signal}),/CANCELLED/);
  assert.throws(()=>p.sampleBiomes({...q,config:{dimensionIds:{mercury:39}}}),/ID/);
  for(const extra of [{width:0},{height:1.5},{step:257},{x:29999999},{dimension:'overworld'}])assert.throws(()=>p.sampleBiomes({...q,...extra}));
  assert.equal(p.predictStructures,undefined);assert.equal(p.predictResources,undefined);
});

test('dimension switching uses registered biome names and describes multi-biome maps without a pack translation',()=>{
  const biomeRegistry = new BiomeRegistry();
  biomeRegistry.register({key:'test:space', zh:'太空', en:'Space', color:'#788088'});
  const styles = new Map(), attributes = new Map();
  const note = {
    style:{setProperty:(key,value)=>styles.set(key,value), removeProperty:key=>styles.delete(key)},
    toggleAttribute:(key,on)=>attributes.set(key,on),
  };
  const elements = {'mode-note':note, 'biome-name':{}, 'map-title':{}}, view = {};
  const render = (dimension,language) => renderDimensionSummary(dimension, {
    language, view, biomeRegistry, $:id=>elements[id],
  });
  const mercury = {key:'mercury', zh:'水星', en:'Mercury', map:true, uniformBiome:'test:space', note:'已配置'};
  render(mercury,'zh');
  assert.equal(note.textContent,'生物群系：太空');
  assert.equal(elements['biome-name'].textContent,'水星 · 太空');
  assert.equal(attributes.get('data-biome'),true);
  assert.equal(styles.get('--biome-color'),'#788088');
  render(mercury,'en');
  assert.equal(elements['biome-name'].textContent,'Mercury · Space');

  const twilight = {key:'twilight', zh:'暮色森林', en:'Twilight Forest', map:true, note:'已校准'};
  render(twilight,'en');
  assert.equal(elements['map-title'].textContent,'Twilight Forest');
  assert.equal(note.textContent,'Biome preview from the installed environment pack.');
  assert.equal(note.title,note.textContent);
  assert.equal(elements['biome-name'].textContent,'');
  assert.equal(attributes.get('data-biome'),false);
  assert.equal(styles.has('--biome-color'),false);
  assert.equal(view.backgroundColor,null);
  render({...twilight,noteEn:'Custom pack description.'},'en');
  assert.equal(note.textContent,'Custom pack description.');
  render({...twilight,map:false},'en');
  assert.equal(note.textContent,'Solid background · Biome distribution unavailable');
  assert.equal(view.backgroundColor,'#737b83');
});
