import {vegetationIcons} from './assets/vegetation/catalog.js';

export function createBiomeSearchUI({input, popup, status, onFilter, onChoose}) {
  let index, lang = 'zh', chosen = null, results, active = -1, open = false, scope;
  const label = entry => entry[lang] || entry.en;
  function close() {
    open = false; popup.hidden = true; active = -1;
    input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
  }
  function highlight(next) {
    active = next;
    [...popup.children].forEach((row, i) => row.setAttribute('aria-selected', String(i === active)));
    const row = popup.children[active];
    if (row) {input.setAttribute('aria-activedescendant', row.id); row.scrollIntoView({block:'nearest'});}
    else input.removeAttribute('aria-activedescendant');
  }
  function render() {
    if (!index) return;
    results = index.search(input.value, chosen);
    onFilter(results.keys);
    const plant = results.selection?.kind === 'vegetation' ? results.selection : null;
    status.hidden = !plant;
    status.textContent = plant ? (lang === 'zh'
      ? `${plant.zh} · ${plant.mod} · ${plant.keys.length} 个候选群系。仅表示可能生成。`
      : `${plant.en} · ${plant.mod} · ${plant.keys.length} candidate biomes. Generation is not guaranteed.`) : '';
    if (plant && (lang === 'zh' ? plant.zhNote : plant.note)) status.textContent += ' ' + (lang === 'zh' ? plant.zhNote : plant.note);
    if (!open) {
      close();
      return;
    }
    popup.replaceChildren(...results.candidates.map((entry, i) => {
      const row = document.createElement('div'), name = document.createElement('span'), detail = document.createElement('small');
      const texture = entry.kind === 'vegetation' && vegetationIcons[entry.id];
      const symbol = document.createElement(texture ? 'img' : 'span'), text = document.createElement('span');
      symbol.className = texture ? 'vegetation-texture' : entry.kind === 'biome' ? 'biome-swatch' : 'ui-icon trees vegetation-symbol';
      if (texture) {symbol.src = './assets/vegetation/' + texture; symbol.alt = '';}
      symbol.setAttribute('aria-hidden', 'true');
      if (entry.color) symbol.style.backgroundColor = entry.color;
      text.className = 'biome-suggestion-text';
      row.id = `biome-suggestion-${i}`; row.className = 'biome-suggestion'; row.dataset.index = i;
      row.setAttribute('role', 'option'); row.setAttribute('aria-selected', 'false');
      name.textContent = label(entry);
      detail.textContent = entry.kind === 'vegetation'
        ? `${lang === 'zh' ? entry.en + ' · ' : entry.zh + ' · '}${entry.mod} · ${entry.keys.length}${lang === 'zh' ? ' 个群系' : ' biomes'}`
        : `${lang === 'zh' ? entry.en : entry.zh} · ${lang === 'zh' ? '生物群系' : 'Biome'}`;
      text.append(name, detail); row.append(symbol, text); return row;
    }));
    active = -1; input.removeAttribute('aria-activedescendant');
    popup.hidden = !results.candidates.length;
    input.setAttribute('aria-expanded', String(!popup.hidden));
  }
  function choose(i) {
    const entry = results?.candidates[i];
    if (!entry) return;
    chosen = {id:entry.id, kind:entry.kind}; input.value = label(entry);
    close(); render(); onChoose(entry);
  }
  input.oninput = () => {chosen = null; open = true; render();};
  input.onfocus = input.onclick = () => {open = true; render();};
  input.onblur = close;
  popup.onpointerdown = event => event.preventDefault();
  popup.onclick = event => {
    const row = event.target.closest('[data-index]');
    if (row && popup.contains(row)) choose(Number(row.dataset.index));
  };
  input.onkeydown = event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {event.preventDefault(); event.stopPropagation(); close();}
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {open = true; render();}
      const count = results?.candidates.length || 0;
      if (count) highlight(active < 0 ? (event.key === 'ArrowDown' ? 0 : count - 1) : (active + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
    } else if (event.key === 'Enter' && open && active >= 0) {event.preventDefault(); choose(active);}
  };
  return {
    sync(search, language, nextScope) {
      const changedScope = scope !== undefined && scope !== nextScope;
      scope = nextScope;
      index = search; lang = language;
      if (chosen) {
        const selection = index.search(input.value, chosen).selection;
        if (selection) input.value = label(selection);
        else chosen = null;
      }
      input.placeholder = lang === 'zh' ? '搜索生物群系/植被...' : 'Search biomes/vegetation...';
      input.setAttribute('aria-label', lang === 'zh' ? '搜索生物群系或植被' : 'Search biomes or vegetation');
      popup.setAttribute('aria-label', lang === 'zh' ? '生物群系与植被候选' : 'Biome and vegetation suggestions');
      render();
      if (changedScope && results.selection?.kind === 'vegetation') onChoose(results.selection);
    },
    get keys() {return results?.keys || new Set();},
    get filtered() {return !!input.value.trim();},
  };
}
