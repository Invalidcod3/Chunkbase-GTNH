import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BiomeRegistry} from '../dist/engine/biome-registry.js';
import {NAMED_DISPLAY_COLORS} from '../dist/engine/biome-display-colors.js';

test('shared Overworld biome names use one desktop palette regardless of namespace or numeric ID',async()=>{
  const packs=JSON.parse(await readFile(new URL('../dist/packs/registry.json',import.meta.url),'utf8')).packs;
  const registry=new BiomeRegistry();let count=0;
  for(const b of packs.find(p=>p.id==='rwg2-smooth-2.0.6').biomes){
    const name=b.en.trim().toLowerCase(),color=NAMED_DISPLAY_COLORS[name];assert.ok(color,name);
    const a=registry.register({...b,key:'alpha:test_'+count,color:'#ffffff',legacy:[]});
    const r=registry.register({...b,color:'#000000',legacy:[]});assert.equal(a.color,r.color);assert.equal(r.color,color);count++;
  }
  assert.ok(count>60);assert.equal(NAMED_DISPLAY_COLORS['tainted land'],'#30203f');
  assert.equal(NAMED_DISPLAY_COLORS['shield'],'#214e3a');assert.equal(NAMED_DISPLAY_COLORS['deep ocean'],'#213b67');
});
