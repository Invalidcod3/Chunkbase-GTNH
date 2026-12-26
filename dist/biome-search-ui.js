import {createVegetationCatalog} from './biome-search.js';
import {catalogLoader} from './ui-catalog.js';

const loadPlants = catalogLoader(new URL('./data/vegetation-catalog.js',import.meta.url),createVegetationCatalog);
const loadIcons = catalogLoader(new URL('./assets/vegetation/catalog.js',import.meta.url),data=>data.vegetationIcons);

export function createBiomeSearchUI({input, popup, status, onFilter, onChoose}) {
  let index, lang = 'zh', chosen = null, results, active = -1, open = false, scope;
  let catalog, icons, iconRequest, loading = false, failed = false, pendingIndex;
  // Navigation belongs to the popup. A submitted action belongs to the query
  // and world at the time of submission, even after focus or text changes.
  const pending = [];
  function cancelFilter() {pending.length = 0; pendingIndex = undefined;}
  const wrap = (i,count) => ((i % count) + count) % count;
  const label = entry => entry[lang] || entry.en;
  function close() {
    open = false; popup.hidden = true; active = -1;
    pendingIndex = undefined;
    input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
  }
  function highlight(next) {
    active = next;
    [...popup.children].forEach((row, i) => row.setAttribute('aria-selected', String(i === active)));
    const row = popup.children[active];
    if (row) {input.setAttribute('aria-activedescendant', row.id); row.scrollIntoView({block:'nearest'});}
    else input.removeAttribute('aria-activedescendant');
  }
  function render(preserveActive = false) {
    if (!index) return;
    const previous = preserveActive && results?.candidates[active];
    results = index.search(input.value, chosen);
    onFilter(results.keys,loading);
    const plant = results.selection?.kind === 'vegetation' ? results.selection : null;
    status.hidden = !plant;
    status.textContent = plant ? (lang === 'zh'
      ? `${plant.zh} · ${plant.mod} · ${plant.keys.length} 个候选群系。仅表示可能生成。`
      : `${plant.en} · ${plant.mod} · ${plant.keys.length} candidate biomes. Generation is not guaranteed.`) : '';
    if (plant && (lang === 'zh' ? plant.zhNote : plant.note)) status.textContent += ' ' + (lang === 'zh' ? plant.zhNote : plant.note);
    if (!chosen && (open || input.value.trim()) && (loading || failed)) {
      status.hidden = false;
      status.textContent = failed
        ? (lang === 'zh' ? '植被目录加载失败。仍可搜索群系，重新聚焦可重试。' : 'Vegetation unavailable. Biome search still works. Focus again to retry.')
        : (lang === 'zh' ? '正在加载植被目录…' : 'Loading vegetation…');
    }
    if (!open) {
      close();
      return;
    }
    popup.replaceChildren(...results.candidates.map((entry, i) => {
      const row = document.createElement('div'), name = document.createElement('span'), detail = document.createElement('small');
      const texture = entry.kind === 'vegetation' && icons?.[entry.id];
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
    if (previous) {
      const i = results.candidates.indexOf(previous);
      if (i >= 0) highlight(i);
    }
  }
  async function requestVegetation(retryIcons = false) {
    if (!index) return;
    // A missing texture list must not disable the search rules.
    if (!iconRequest && (!catalog || retryIcons)) iconRequest = loadIcons().then(data => {
      icons = data;
      if (catalog && open) render(true);
    }, () => {iconRequest = undefined;});
    if (catalog || loading) return;
    loading = true; failed = false;
    try {
      const data = await loadPlants();
      // Use the current index, query and language, even after a world switch.
      index.addVegetation(data);
      catalog = data;
    } catch {failed = true;}
    loading = false;
    render(true);
    if (failed) {
      pendingIndex = undefined;
      return; // Keep submitted actions for an explicit retry.
    }
    // Replay in order: a later exclusion can overlap an earlier plant match.
    for (const action of pending.splice(0)) {
      const matches = index.search(action.text);
      if (action.apply) action.apply(matches.keys);
      else if (matches.candidates.length) {
        const entry = matches.candidates[wrap(action.cursor,matches.candidates.length)];
        choose(entry, input.value === action.text, action.highlight);
      }
    }
    const count = results.candidates.length;
    if (open && pendingIndex !== undefined && count) {
      highlight(wrap(pendingIndex,count));
    }
    pendingIndex = undefined;
  }
  function choose(entry, updateText = true, highlight = true) {
    if (!entry) return;
    if (updateText) {
      chosen = {id:entry.id, kind:entry.kind}; input.value = label(entry);
      close(); render();
    }
    onChoose(entry,highlight);
  }
  input.oninput = () => {
    chosen = null; open = true; pendingIndex = undefined;
    if (!failed) requestVegetation();
    render();
  };
  input.onpointerenter = () => {if (!failed) requestVegetation();};
  input.onfocus = input.onclick = () => {open = true; requestVegetation(true); render();};
  input.onblur = close;
  popup.onpointerdown = event => event.preventDefault();
  popup.onclick = event => {
    const row = event.target.closest('[data-index]');
    if (row && popup.contains(row)) choose(results.candidates[Number(row.dataset.index)]);
  };
  input.onkeydown = event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {event.preventDefault(); event.stopPropagation(); cancelFilter(); close();}
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {open = true; requestVegetation(); render();}
      const count = results?.candidates.length || 0;
      if (count) highlight(active < 0 ? (event.key === 'ArrowDown' ? 0 : count - 1) : (active + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
      else if (loading) pendingIndex = event.key === 'ArrowDown' ? (pendingIndex ?? -1)+1 : (pendingIndex ?? 0)-1;
    } else if (event.key === 'Enter' && open && loading && pendingIndex !== undefined) {
      event.preventDefault();
      pending.push({text:input.value,cursor:pendingIndex,highlight:true});
      pendingIndex = undefined;
    } else if (event.key === 'Enter' && open && active >= 0) {event.preventDefault(); choose(results.candidates[active]);}
  };
  return {
    sync(search, language, nextScope) {
      const changedScope = scope !== undefined && scope !== nextScope;
      if (changedScope) cancelFilter();
      scope = nextScope;
      index = search; lang = language;
      if (catalog) index.addVegetation(catalog);
      else if (input.value.trim() && !failed) requestVegetation();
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
    applyFilter(apply) {
      if (loading && !chosen) {
        pending.push({text:input.value,apply});
        if (!results.keys.size) return;
      }
      apply(results.keys);
    },
    cancelFilter,
    keepHighlightSetting() {for (const action of pending) action.highlight = false;},
    get keys() {return results?.keys || new Set();},
    get filtered() {return !!input.value.trim();},
  };
}
