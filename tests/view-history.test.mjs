import test from 'node:test';
import assert from 'node:assert/strict';
import {recentViews,rememberView} from '../dist/view-history.js';

function storage() {
  const records = new Map();
  return {get length(){return records.size;},key:i=>Array.from(records.keys())[i],
    getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
}
const view = {seed:'-9223372036854775808',dimension:'overworld',x:0.5,z:-14.75,level:-3,
  config:{overworldGenerator:'rwg-alpha'}};

test('seed history preserves exact views independently by seed, dimension, generator and installation',()=>{
  const s = storage();
  for (const changes of [{},{dimension:'end'},{config:{overworldGenerator:'rwg2-smooth'}},{seed:'9223372036854775807'}])
    rememberView(s,'a',{...view,...changes});
  rememberView(s,'b',{...view,x:42});
  rememberView(s,'a',{...view,x:17});
  const items = recentViews(s,'a');
  assert.equal(items.length,4);
  assert.deepEqual(items[0],{seed:view.seed,dimension:view.dimension,generator:'rwg-alpha',
    x:17,z:view.z,level:view.level,time:items[0].time});
  assert.equal(items[1].seed,'9223372036854775807');
  assert.deepEqual(recentViews(s,'b').map(i=>i.x),[42]);
});

test('explicit ore versions keep mixed-version worlds distinct without duplicating an older Alpha entry',()=>{
  const s=storage();
  rememberView(s,'a',view);
  for(const oreGenerator of ['gt-2.8.4','gt-2.9'])
    rememberView(s,'a',{...view,config:{...view.config,oreGenerator}});
  assert.deepEqual(recentViews(s,'a').map(r=>r.oreGenerator),['gt-2.9','gt-2.8.4']);
});

test('the most recent twelve views survive invalid records and eviction',()=>{
  const s = storage();
  rememberView(s,'a',{...view,seed:'9223372036854775808'});
  rememberView(s,'a',{...view,x:NaN});
  assert.equal(s.length,0);
  for (let i=0;i<15;i++) rememberView(s,'a',{...view,seed:String(i)});
  assert.equal(s.length,12);
  assert.deepEqual(recentViews(s,'a').map(i=>Number(i.seed)),Array.from({length:12},(_,i)=>14-i));
  s.setItem(s.key(0),'{');
  assert.equal(recentViews(s,'a').length,11);
});
