import test from 'node:test';
import assert from 'node:assert/strict';
import {createViewSession} from '../dist/view-session.js';
import {recentViews} from '../dist/view-history.js';
import {validateConfig} from '../dist/engine/config.js';
import {viewPreferenceStore} from '../dist/preferences.js';

function pages() {
  const data=new Map(), writes=[];
  let fail=false;
  const storage={get length(){return data.size;},key:i=>Array.from(data.keys())[i],
    getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k),
    setItem(k,v){if(fail)throw Error('quota');writes.push(k);data.set(k,v);}};
  const config=validateConfig({schemaVersion:2});
  const store=viewPreferenceStore({directory:'/',build:{schemaVersion:1,type:'native-static'},packs:[],config});
  const initial={seed:'9007199254740993',dimension:'overworld',markerMode:'ORES',x:1900,z:0,level:0,
    filtered:[],biomeSelection:{enabled:false,defaultSelected:false,exceptions:[]},
    flags:{showBiomes:true,showStructures:true,grid:false,inertia:true,smooth:false},
    resourceFilter:{id:'',text:'',minimum:0,minY:0,maxY:255,excludedIds:[]},config};
  const read=()=>store.read(storage,['overworld','moon'])?.value;
  const session=()=>createViewSession(storage,store.key,read);
  const open=()=>{
    const page=session(), view=read()??structuredClone(initial);
    page.markClean(view);
    return {page,view};
  };
  return {open,read,writes,block:value=>{fail=value;},history:()=>recentViews(storage,store.key)};
}

test('a pristine tab cannot update another tab’s current view, history order or coordinates',()=>{
  const {open,read,writes,history}=pages();
  const a=open(), b=open();
  a.page.save(a.view);
  assert.equal(writes.length,0);
  a.view.x=0;a.page.save(a.view);
  const saved=writes.length;
  b.page.save(b.view);
  b.page.rememberLeaving(b.view);
  assert.equal(writes.length,saved);
  assert.equal(read().x,0);
  assert.equal(history()[0].x,0);
  a.view.seed='-17';
  a.page.save(a.view);
  const times=history();
  b.page.save(b.view);
  assert.deepEqual(history(),times);
  assert.equal(read().seed,'-17');
});

test('edits in a stale tab preserve remote navigation and locally saved changes are not replayed twice',()=>{
  const {open,read,writes,history}=pages();
  const a=open(),b=open();
  Object.assign(a.view,{x:-40,z:45,level:3});
  a.view.resourceFilter.text='copper';
  a.page.save(a.view);
  b.view.flags.grid=true;
  b.page.save(b.view);
  b.view.flags.inertia=false;
  b.view.resourceFilter.excludedIds.push('iron');
  b.page.save(b.view);
  const saved=read();
  assert.equal(saved.flags.grid,true);
  assert.equal(saved.flags.inertia,false);
  assert.deepEqual([saved.x,saved.z,saved.level],[-40,45,3]);
  assert.equal(saved.resourceFilter.text,'copper');
  assert.deepEqual(saved.resourceFilter.excludedIds,['iron']);
  assert.equal(history()[0].x,-40);
  const count=writes.length;
  b.page.save(b.view);
  assert.equal(writes.length,count);
  b.view.seed='7';b.page.save(b.view);
  assert.equal(read().seed,'7');
});

test('resuming an old page and editing a display option keeps the other page’s world and resource scope',()=>{
  const {open,read,history}=pages();
  const a=open(),b=open();
  Object.assign(a.view,{seed:'-999',dimension:'moon',markerMode:'FLUID',x:750,z:820,level:-2});
  a.view.resourceFilter.excludedIds=['oil'];
  a.view.config.oreGenerator='gt-2.8.4';
  a.page.save(a.view);
  b.view.flags.smooth=true;
  b.view.resourceFilter.excludedIds=['copper'];
  b.page.save(b.view);
  const latest=read();
  assert.deepEqual(latest,{version:1,...a.view,flags:{...a.view.flags,smooth:true}});
  assert.deepEqual(history().map(v=>[v.seed,v.dimension,v.x]),[['-999','moon',750]]);
});

test('a failed save stays dirty and navigation before the timer keeps the previous position',()=>{
  const {open,read,block,history}=pages();
  const {page,view}=open();
  view.flags.grid=true;
  block(true);page.save(view);
  assert.equal(read(),undefined);
  block(false);page.save(view);
  assert.equal(read().flags.grid,true);
  view.x=-845;
  page.rememberLeaving(view);
  view.seed='5';page.save(view);
  assert.deepEqual(history().map(v=>[v.seed,v.x]),[['5',-845],['9007199254740993',-845]]);
});
