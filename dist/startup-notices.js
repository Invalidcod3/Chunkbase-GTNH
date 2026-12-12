import {createNoticeDiagram} from './notice-diagram.js';
import {bindNoticeDialogs} from './notice-dialogs.js';
import {initialLanguage,translatePage} from './page-language.js';

const $ = id => document.getElementById(id);
let diagram;
function prepareUsageNotes() {
  diagram ??= createNoticeDiagram($('notice-diagram'), () => document.documentElement.lang === 'en' ? 'en' : 'zh');
}
export function refreshNoticeLanguage() {
  diagram?.refresh();
}

// The update dialog can open before the map is ready to attach its tile store.
export const diskCachePreference = {enabled: true, onChange: null};
const diskCacheKey = 'amidst-map-disk-cache-v1';
const diskCacheControls = document.querySelectorAll('#update-map-disk-cache, #map-disk-cache');
function applyDiskCachePreference(enabled) {
  for (const input of diskCacheControls) input.checked = enabled;
  if (diskCachePreference.enabled === enabled) return;
  diskCachePreference.enabled = enabled;
  diskCachePreference.onChange?.();
}
function restoreDiskCachePreference() {
  let enabled = true;
  try { enabled = localStorage.getItem(diskCacheKey) !== 'off'; } catch {}
  applyDiskCachePreference(enabled);
}
restoreDiskCachePreference();
for (const input of diskCacheControls) {
  input.addEventListener('change', () => {
    applyDiskCachePreference(input.checked);
    try { localStorage.setItem(diskCacheKey, input.checked ? 'on' : 'off'); } catch {}
  });
}
window.addEventListener('storage', ({key}) => {
  if (key === diskCacheKey || key === null) restoreDiskCachePreference();
});

// The calibrated environment and its saved generator may still be loading.
export let startupGenerator = null;
const generatorSelects = [$('notice-overworld-generator'), $('update-overworld-generator'), $('overworld-generator')];
for (const select of generatorSelects) {
  select.onchange = () => {
    startupGenerator = select.value;
    for (const other of generatorSelects) other.value = startupGenerator;
  };
}

for (const dialog of document.querySelectorAll("dialog"))
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  });

if (initialLanguage === 'en') translatePage(initialLanguage);
bindNoticeDialogs({$, prepareUsageNotes});
