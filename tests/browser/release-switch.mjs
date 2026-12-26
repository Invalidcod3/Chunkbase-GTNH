const firstSeed='9007199254740993', secondSeed='-9223372036854775808';
const views=()=>Object.keys(localStorage).filter(k=>k.startsWith('amidst-view-v2:'));
const saved=()=>JSON.parse(localStorage.getItem(views()[0]));
const advance=()=>fetch('/release-phase',{method:'POST'});
const dispatch=(el,name)=>el.dispatchEvent(new Event(name,{bubbles:true}));

async function until(check,description) {
  const start=performance.now();
  while (!check()) {
    if (performance.now()-start>25000) throw Error('Timed out waiting for '+description);
    await new Promise(resolve=>setTimeout(resolve,50));
  }
}

async function openMap() {
  const current=await (await fetch('/release-phase',{cache:'no-store'})).text();
  const frame=document.createElement('iframe');
  frame.width='1120';
  frame.height='720';
  frame.src='/';
  document.body.replaceChildren(frame);
  const el=id=>frame.contentDocument?.getElementById(id);
  await until(()=>el('map-loading')?.hidden && el('dimension')?.options.length>=42,'the calibrated map');
  const url=frame.contentDocument.querySelector('script[src$="/app.js"]').src;
  if (!url.endsWith('/r/'+current+'/app.js')) throw Error('Wrong application entry: '+url);
  for (const dialog of frame.contentDocument.querySelectorAll('dialog[open]')) dialog.close();
  function select(id,value) {
    el(id).value=value;
    dispatch(el(id),'change');
  }
  return {frame,el,select};
}

async function saveSeed({el},seed) {
  el('seed').value=seed;
  el('seed-form').requestSubmit();
  await until(()=>saved()?.seed===seed,'saving seed '+seed);
  if (views().length!==1) throw Error('Release switch created another view key');
}

async function verifyNetherVein({el,select}) {
  select('dimension','nether');
  select('marker-mode','ORES');
  await until(()=>parseInt(el('count').textContent)>0 && /矿脉|ore candidates/.test(el('count').textContent),'Nether ores');
  const canvas=el('map-canvas'), box=canvas.getBoundingClientRect(), menu=el('map-context-menu');
  // Use the map's own hit testing. At the default zoom several ore centres
  // are visible within 20 CSS pixels of the centre of the map.
  function hit() {
    for (let x=-20;x<=20;x+=5) for (let z=-20;z<=20;z+=5) {
      canvas.dispatchEvent(new MouseEvent('contextmenu',{button:2,bubbles:true,cancelable:true,
        clientX:box.x+box.width/2+x,clientY:box.y+box.height/2+z}));
      if (!menu.hidden && !menu.querySelector('[data-verification]').hidden) return true;
    }
    return false;
  }
  if (!hit()) throw Error('No selectable Nether ore near the map centre');
  menu.querySelector('[data-action="verify"]').click();
  const panel=el('verification-panel');
  await until(()=>!panel.hidden && panel.querySelector('li'),'Nether ore verification');
  if (!panel.querySelector('.verification-status').textContent.includes('25')) throw Error('Missing first-chunk estimates');
  select('marker-mode','STRUCTURE');
  select('dimension','overworld');
  await until(()=>saved()?.dimension==='overworld' && saved()?.markerMode==='STRUCTURE','restoring the Overworld');
}

async function endOres({el},terrain,ores) {
  if(el('overworld-generator').value!==terrain || el('ore-generator').value!==ores ||
      el('dimension').value!=='end' || el('marker-mode').value!=='ORES')
    throw Error('Lost the selected End ore algorithm '+terrain+' / '+ores);
  await until(()=>saved()?.dimension==='end' && saved().markerMode==='ORES' &&
    saved().config.oreGenerator===ores && saved().config.overworldGenerator===terrain &&
    el('progress').hidden && parseInt(el('count').textContent)>0 &&
    /矿脉|ore candidates/.test(el('count').textContent),'complete End ore scan for '+terrain+' / '+ores);
  const {seed,x,z,level}=saved();
  return JSON.stringify([seed,x,z,level,el('count').textContent]);
}

async function check() {
  localStorage.setItem('amidst-map-disk-cache-v1','off');
  localStorage.setItem('amidst-compute-parallelism-v1','2');
  localStorage.setItem('amidst-notice-seen','true');
  const original=await openMap();
  await saveSeed(original,firstSeed);
  const key=views()[0];
  await advance();
  await verifyNetherVein(original);
  original.frame.remove();

  let newer=await openMap();
  if (newer.el('seed').value!==firstSeed || views()[0]!==key) throw Error('Lost the saved seed on upgrade');
  await saveSeed(newer,secondSeed);
  newer.el('settings-open').click();
  if (![...newer.el('seed-history').options].some(o=>o.text.startsWith(firstSeed+' · ')))
    throw Error('Missing previous seed history');
  newer.el('settings-dialog').close();
  const counts=new Map();
  for(const [terrain,ores] of [['rwg2-smooth-291','gt-2.8.4'],['rwg-alpha','gt-2.9'],['rwg2-smooth-291','gt-2.9']]) {
    newer.select('overworld-generator',terrain);
    newer.select('ore-generator',ores);
    newer.select('dimension','end');
    newer.select('marker-mode','ORES');
    const before=await endOres(newer,terrain,ores);
    const count=newer.el('count').textContent;
    if(counts.has(ores) && counts.get(ores)!==count)throw Error('Terrain changed the End result for '+ores);
    counts.set(ores,count);
    await advance();
    const input=newer.el('biome-search');
    input.value='ic2 rubber';
    dispatch(input,'focus');
    dispatch(input,'input');
    await until(()=>/Rubber tree/i.test(newer.el('biome-suggestions').textContent),'plant search after rollback');
    newer.frame.remove();
    const restored=await openMap();
    if (restored.el('seed').value!==secondSeed || views()[0]!==key) throw Error('Lost the saved seed on rollback');
    // Let the older page normalize and write its own configuration on exit.
    restored.frame.remove();
    await advance();
    newer=await openMap();
    if (await endOres(newer,terrain,ores)!==before || views().length!==1 || views()[0]!==key)
      throw Error('Re-upgrade changed the saved view or predicted ore count');
  }
  if(new Set(counts.values()).size!==2)throw Error('The selected world did not distinguish the two ore versions');
}

const report=body=>fetch('/release-result',{method:'POST',body});
await check().then(()=>report('ok'),error=>report(error.stack || String(error)));
