export async function checkResourceFilters({open,until,saved,key,previous}) {
  const view={...previous,seed:'812315',dimension:'overworld',markerMode:'ORES',x:1900,z:0,level:0,
    config:{...previous.config,overworldGenerator:'rwg2-smooth-291',oreGenerator:'gt-2.9'},
    resourceFilter:{text:'x'.repeat(513),minimum:0,id:'',minY:0,maxY:255,excludedIds:[]}};
  localStorage.setItem(key,JSON.stringify(view));
  const page=await open(null), {el,frame}=page;
  await until('restoring an oversized search',()=>el('map-loading').hidden && saved()?.resourceFilter.text.length===512);
  const search=el('resource-search');
  if(search.maxLength!==512 || search.value!=='x'.repeat(512) || el('seed').value!==view.seed ||
      saved().markerMode!=='ORES' || saved().x!==view.x || saved().level!==view.level)
    throw Error('An oversized stored search reset the view');
  for(const dialog of frame.contentDocument.querySelectorAll('dialog[open]'))dialog.close();
  if(el('filter-panel').inert)el('sidebar-reopen').click();
  await until('editable resource input',()=>search.getBoundingClientRect().width>0);
  search.value='';
  search.focus();
  const pasted=frame.contentDocument.execCommand('insertText',false,'a'.repeat(513));
  if(search.value!=='a'.repeat(512))throw Error('Unexpected paste result '+JSON.stringify({
    pasted,focused:frame.contentDocument.activeElement.id,length:search.value.length,first:search.value[0],
  }));
  await until('saving a bounded paste',()=>saved().resourceFilter.text===search.value);

  const enter=(id,value)=>{
    el(id).value=value;
    el(id).dispatchEvent(new frame.contentWindow.Event(id==='marker-mode'?'change':'input',{bubbles:true}));
  };
  const count=()=>parseInt(el('count').textContent);
  const settled=(mode,n,expected)=>until(mode+' count '+n+' with '+JSON.stringify(expected),()=>{
    const record=saved();
    return record?.markerMode===mode && el('progress').hidden && count()===n &&
      page.calls.some(m=>m.action==='predictResources' && m.query.seed===view.seed && m.query.mode===mode) &&
      Object.entries(expected).every(([k,v])=>JSON.stringify(record.resourceFilter[k])===JSON.stringify(v));
  });
  enter('resource-search','');
  await settled('ORES',3,{text:''});
  enter('ore-min-y',150);
  enter('ore-max-y',140);
  el('resources-none').click();
  if(el('resource-filters').querySelector('input:not(:checked)'))throw Error('Rejected ore filter changed checkboxes');
  enter('marker-mode','FLUID');
  enter('resource-search','oil');
  enter('minimum-fluid',10);
  await settled('FLUID',1,{text:'oil',minimum:10,minY:150,maxY:255,excludedIds:[]});
  if(!el('toast').hidden)throw Error('Stale ore filter warning');
  enter('minimum-fluid',-1);
  const checkbox=el('resource-filters').querySelector('[data-id="oil"] input');
  checkbox.click();
  if(!checkbox.checked || count()!==1)throw Error('Invalid fluid edit removed the current results');
  enter('marker-mode','ORES');
  enter('resource-search','copper');
  enter('ore-min-y',44);
  await settled('ORES',1,{text:'copper',minimum:10,minY:44,maxY:255,excludedIds:[]});
  if(!el('toast').hidden || el('minimum-fluid').value!=='10' || el('ore-max-y').value!=='255')
    throw Error('Layer switch kept an invalid draft or warning');
  el('resources-none').click();
  await settled('ORES',0,{excludedIds:['ore.mix.iron','ore.mix.copper']});
  el('resources-all').click();
  await settled('ORES',1,{excludedIds:[]});
  frame.remove();
  const reopened=await open(null);
  await until('reopening copper filter',()=>reopened.el('map-loading').hidden && reopened.el('progress').hidden &&
    parseInt(reopened.el('count').textContent)===1 && reopened.el('resource-search').value==='copper');
  reopened.frame.remove();
}
