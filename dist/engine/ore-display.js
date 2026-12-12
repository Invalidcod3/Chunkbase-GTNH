// One self-contained dictionary per viewport reply. Point verification and
// fluid fields are small or have different payloads and use the regular wire format.
export function packOreDisplay(result) {
  const markers = Array.isArray(result) ? result : result?.items;
  if (!Array.isArray(markers) || markers.length < 2) return;
  const displays = [], byIcon = new Map(), refs = [];
  for (const marker of markers) {
    const {name,color,materials,icon} = marker;
    // Third-party providers may use structured materials. Preserve their original shape.
    if (typeof color !== 'string' || (materials !== undefined && typeof materials !== 'string')) return;
    let variants = byIcon.get(icon);
    if (!variants) byIcon.set(icon, variants = new Map());
    const hasMaterials = Object.hasOwn(marker,'materials'), hasIcon = Object.hasOwn(marker,'icon');
    const key = JSON.stringify([name,color,materials,hasMaterials,hasIcon]);
    let index = variants.get(key);
    if (index === undefined) {
      const display = {name,color};
      if (hasMaterials) display.materials = materials;
      if (hasIcon) display.icon = icon;
      index = displays.push(display) - 1;
      variants.set(key,index);
    }
    refs.push(index);
  }
  if (displays.length === markers.length) return;
  const rows = markers.map(({name,color,materials,icon,...point}, i) => ({...point,name:refs[i]}));
  return {oreDisplays:displays, result:Array.isArray(result) ? rows : {...result,items:rows}};
}

export function restoreOreDisplay(result, displays) {
  const rows = Array.isArray(result) ? result : result.items;
  for (const row of rows) {
    if (!Number.isInteger(row.name) || !Object.hasOwn(displays,row.name)) throw Error('无效矿脉显示索引');
    Object.assign(row, displays[row.name]);
  }
  return result;
}
