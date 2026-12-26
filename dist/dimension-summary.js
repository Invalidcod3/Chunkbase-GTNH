function englishMapNote(dimension, fixedBiome) {
  if (dimension.noteEn) return dimension.noteEn;
  if (dimension.key === 'end') return 'Fresh End; schematic island areas match the desktop preview.';
  if (dimension.key === 'overworld') return 'RWG biome preview. Using the installed environment pack.';
  if (fixedBiome) return 'Single-biome preview. Using environment configuration.';
  return 'Biome preview from the installed environment pack.';
}

export function renderDimensionSummary(dimension, {language, view, $, biomeRegistry}) {
  const name = dimension[language];
  const zh = language === 'zh';
  const fixedBiome = biomeRegistry.get(dimension.uniformBiome || dimension.biome);
  const note = $('mode-note');
  $('map-title').textContent = name;

  if (dimension.map) {
    note.textContent = zh ? dimension.note : englishMapNote(dimension, fixedBiome);
  } else {
    note.textContent = zh ? '单色底图 · 群系分布暂未提供' : 'Solid background · Biome distribution unavailable';
  }
  note.title = zh ? dimension.note : dimension.noteEn || note.textContent;
  note.toggleAttribute('data-biome', Boolean(fixedBiome));
  if (fixedBiome) {
    note.textContent = (zh ? '生物群系：' : 'Biome: ') + fixedBiome[language];
    note.style.setProperty('--biome-color', fixedBiome.color);
    $('biome-name').textContent = name + ' · ' + fixedBiome[language];
  } else {
    note.style.removeProperty('--biome-color');
    $('biome-name').textContent = '';
  }
  view.backgroundColor = dimension.map ? null : '#737b83';
  view.dirty = true;
}
