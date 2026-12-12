import {resourceTerms} from './i18n/resource-terms.js';
const normalize=value=>value.toLowerCase().replace(/\s+/g,'');
const terms=new Map(),cache=new Map();
for(const [en,zh,...aliases] of resourceTerms){
  const pair={en,zh};
  for(const name of [en,zh,...aliases])terms.set(normalize(name),pair);
}

export function localizeResourceText(value,language='zh'){
  const text=String(value??''),lang=language==='en'?'en':'zh',cacheKey=lang+':'+text;
  if(cache.has(cacheKey))return cache.get(cacheKey);
  // Match whole material names first (including chemical names with commas).
  // Never replace substrings such as Iron inside another material's name.
  const whole=terms.get(normalize(text));
  const result=whole?.[lang]??text.split(/([,，&\[\]])/).map(part=>{
    const translation=terms.get(normalize(part))?.[lang];
    return translation?part.replace(part.trim(),translation):part;
  }).join('');
  if(cache.size>=2048)cache.delete(cache.keys().next().value);
  cache.set(cacheKey,result);return result;
}

export function resourceName(resource,language='zh'){
  return localizeResourceText(resource.name||resource.id||'',language);
}

export function oreTerrainWarning(reason,language) {
  if(reason==='overworld-terrain')return language==='zh'
    ? '当前主世界地形包未提供可用高度数据，受影响矿点显示首次抽选。'
    : 'Overworld terrain heights are unavailable for the selected pack. Affected veins show their first draw.';
  const table = reason === 'ore-table';
  return language === 'zh'
    ? (table ? '矿脉表与校准数据不匹配，当前仅显示首次抽选。' : '暮色地形数据未能加载，受影响矿点显示首次抽选。')
    : (table ? 'Ore table differs from the calibrated profile. Showing first draws only.' : 'Twilight terrain data is unavailable. Affected veins show their first draw.');
}

export function resourceSearchText(resource){
  return [resource.id,resource.name,resource.materials,
    resourceName(resource,'zh'),resourceName(resource,'en'),
    localizeResourceText(resource.materials,'zh'),localizeResourceText(resource.materials,'en')].join(' ').toLowerCase();
}
