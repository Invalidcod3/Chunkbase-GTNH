import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bindNoticeDialogs} from '../dist/notice-dialogs.js';

const [html, manifest] = await Promise.all(['../dist/index.html','../package.json'].map(
  file => readFile(new URL(file,import.meta.url),'utf8'),
));
const versions = [...html.matchAll(/<section\b[^>]*\bdata-update-version="([^"]+)"/g)].map(m=>m[1]);
const current = JSON.parse(manifest).version;
const noticeKey = 'amidst-notice-seen', updateKey = 'amidst-update-seen';

test('the notice entry precedes the map and the first release in its history matches the package',()=>{
  const scripts = [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(scripts,['./startup-notices.js','./app.js']);
  assert.equal(versions[0],current);
  assert.equal(new Set(versions).size,versions.length);
});

class Dialog extends EventTarget {
  open = false;
  showModal() { this.open = true; }
  close() {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  }
}

function visit(saved = new Map(), {
  getStorage = () => ({getItem:key=>saved.get(key) ?? null, setItem:(key,value)=>saved.set(key,value)}),
  sections = versions.map(version=>({dataset:{updateVersion:version},hidden:version !== current})),
} = {}) {
  const usage = new Dialog(), update = new Dialog(), about = new Dialog();
  update.querySelectorAll = selector => {
    assert.equal(selector,':scope > section');
    return sections;
  };
  const elements = {'notice-dialog':usage,'update-dialog':update,'about-dialog':about,'notice-open':{},'update-open':{}};
  bindNoticeDialogs({$:id=>elements[id], getStorage, prepareUsageNotes(){}});
  function reopen(name) {
    about.showModal();
    const event = new Event('click',{cancelable:true});
    elements[name+'-open'].onclick(event);
    assert.ok(event.defaultPrevented);
    assert.equal(about.open,false);
    assert.ok(elements[name+'-dialog'].open);
  }
  return {usage,update,reopen,visible:()=>sections.filter(s=>!s.hidden).map(s=>s.dataset.updateVersion)};
}

test('a first visit repeats the usage notes until closed, then skips the duplicate update on return',()=>{
  const saved = new Map();
  const first = visit(saved);
  assert.ok(first.usage.open && !first.update.open);
  assert.equal(saved.size,0);
  const reloaded = visit(saved);
  assert.ok(reloaded.usage.open);
  reloaded.usage.close();
  assert.equal(saved.get(noticeKey),'true');
  assert.equal(saved.get(updateKey),current);
  const next = visit(saved);
  assert.ok(!next.usage.open && !next.update.open);
});

test('returning visitors see only unread history and confirm the update by closing it',()=>{
  for (const [lastSeen,hidden] of [
    [null,[]], ['unknown',[]], ['rwg2-smooth-1',['0.2.0']], ['0.2.0',['0.2.0']],
    ['0.2.1',['0.2.1','0.2.0']], ['0.2.2',['0.2.2','0.2.1','0.2.0']],
    ['0.3.0',['0.3.0','0.2.2','0.2.1','0.2.0']],
  ]) {
    const saved = new Map([[noticeKey,'true']]);
    if (lastSeen !== null) saved.set(updateKey,lastSeen);
    const page = visit(saved);
    assert.ok(page.update.open && !page.usage.open);
    assert.deepEqual(page.visible(),versions.filter(v=>!hidden.includes(v)));
    assert.equal(saved.get(updateKey) ?? null,lastSeen);
    const reloaded = visit(saved);
    assert.ok(reloaded.update.open);
    reloaded.update.close();
    assert.equal(saved.get(updateKey),current);
    const next = visit(saved);
    assert.ok(!next.usage.open && !next.update.open);
    next.reopen('update');
    assert.deepEqual(next.visible(),[current]);
  }
});

test('closing manually reopened usage notes leaves an unread update untouched',()=>{
  const saved = new Map([[noticeKey,'true'],[updateKey,current]]);
  const page = visit(saved);
  saved.set(updateKey,'0.2.1');
  page.reopen('notice');
  page.usage.close();
  assert.equal(saved.get(updateKey),'0.2.1');
  assert.ok(visit(saved).update.open);
});

test('the previous HTML layout can still acknowledge updates using its version headings',()=>{
  const saved = new Map([[noticeKey,'true'],[updateKey,'0.2.1']]);
  const sections = versions.map(version=>({dataset:{},querySelector:()=>({textContent:'v'+version})}));
  const page = visit(saved,{sections});
  assert.ok(page.update.open);
  assert.deepEqual(sections.map(s=>s.hidden),versions.map(v=>['0.2.1','0.2.0'].includes(v)));
  page.update.close();
  assert.equal(saved.get(updateKey),current);
});

test('blocked storage still allows both dialogs and remembers confirmation for this page',()=>{
  const denied = () => { throw Error('Storage unavailable'); };
  for (const getStorage of [denied, () => ({getItem:denied,setItem:denied})]) {
    const page = visit(undefined,{getStorage});
    assert.ok(page.usage.open);
    page.usage.close();
    page.reopen('update');
    assert.deepEqual(page.visible(),[current]);
    page.update.close();
    assert.ok(visit(undefined,{getStorage}).usage.open);
  }
});
