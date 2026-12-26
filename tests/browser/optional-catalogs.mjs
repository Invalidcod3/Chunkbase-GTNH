export async function checkPlantCatalog(app,el,until) {
  const input=el('biome-search'),list=el('biome-suggestions'),status=el('biome-search-status');
  const event=type=>input.dispatchEvent(new app.Event(type,{bubbles:true}));
  const type=text=>{input.value=text;event('input');};
  const key=key=>input.dispatchEvent(new app.KeyboardEvent('keydown',{key,cancelable:true}));
  const rows=()=>[...el('biome-filters').children].filter(row=>!row.hidden);
  const catalogs=()=>app.performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname)
    .filter(name=>/vegetation-catalog|assets\/(vegetation|resources)\/catalog/.test(name));
  if(catalogs().length || !rows().length)throw Error('Startup loaded optional catalogs or lost the biome list');
  event('focus');type('bamboo');
  await until('vegetation failure notice',()=>!status.hidden && status.textContent.includes('加载失败'));
  if(rows().length!==1 || rows()[0].dataset.key!=='fixture:bamboo')throw Error('Biome-only fallback failed');
  event('blur');event('focus');type('fixture:bamboo');
  el('biomes-all').click();
  el('biome-highlight').click();
  if(!rows()[0].querySelector('input').checked)throw Error('Visible biomes waited for the catalog');
  type('');el('biomes-none').click();el('biome-highlight').click();
  type('cherry');key('ArrowDown');key('Enter');
  // Replay submitted choices in order. Blur closes the popup, not the selection.
  type('ic2 rubber');
  el('language').click();
  key('ArrowUp');key('Enter');event('blur');
  await fetch('/release-plants',{method:'POST'});
  await until('queued English plant search',()=>input.value==='Rubber tree' && list.hidden &&
    status.textContent.includes('IndustrialCraft 2') && el('biome-highlight').checked);
  if(rows().length!==1 || rows()[0].dataset.key!=='fixture:bamboo' || !rows()[0].querySelector('input').checked)
    throw Error('Wrong candidate biomes after catalog recovery');
  await until('saved delayed plant selection',()=>Object.keys(app.localStorage).some(key=>{
    if(!key.startsWith('amidst-view-v2:'))return false;
    const selection=JSON.parse(app.localStorage.getItem(key)).biomeSelection;
    return selection?.enabled && !selection.defaultSelected && selection.exceptions.join()==='fixture:bamboo';
  }));
  // Keep the original window alive so it cannot save on exit to mask a lost
  // change notification from the asynchronous catalog callback.
  const reopened=document.createElement('iframe');
  reopened.width=640;reopened.height=460;reopened.src='/';
  document.body.appendChild(reopened);
  try {
    const doc=()=>reopened.contentDocument;
    await until('reopen delayed plant selection',()=>doc().getElementById('map-loading')?.hidden);
    const checked=doc().querySelectorAll('#biome-filters input:checked');
    if(!doc().getElementById('biome-highlight').checked || checked.length!==1 ||
        checked[0].closest('[data-key]').dataset.key!=='fixture:bamboo')
      throw Error('Reopening changed the confirmed plant selection or highlighting');
  } finally {reopened.remove();}
  el('language').click();
  if(input.value!=='橡胶树')throw Error('The selected plant did not follow the language');
  type('橡胶树');
  await until('plant icon',()=>list.querySelector('img')?.naturalWidth>0);
  type('');event('blur');el('biomes-none').click();el('biome-highlight').click();
  if(!list.hidden || !status.hidden || catalogs().filter(n=>n.endsWith('vegetation-catalog.js')).length!==2)
    throw Error('Repeated vegetation request or stale popup');
}

export async function checkMineralCatalog(el,until) {
  const row=el('resource-filters').querySelector('[data-id="ore.mix.iron"]');
  if(!row || row.querySelector('img'))throw Error('Missing temporary resource symbol');
  const checkbox=row.querySelector('input');
  await fetch('/release-minerals',{method:'POST'});
  await until('ore icon',()=>row.querySelector('img')?.naturalWidth===32);
  if(!checkbox.isConnected || checkbox!==row.querySelector('input') || !checkbox.checked)
    throw Error('Loading resource icons changed the current checkboxes');
}
