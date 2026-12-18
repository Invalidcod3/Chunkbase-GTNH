import {mergeViewEdits, serializePreferences, writePreferences} from './preferences.js';
import {rememberView} from './view-history.js';

function sameWorld(a,b) {
  return a.seed===b.seed && a.dimension===b.dimension &&
    a.config.overworldGenerator===b.config.overworldGenerator && a.config.oreGenerator===b.config.oreGenerator;
}
const samePosition = (a,b) => a.x===b.x && a.z===b.z && a.level===b.level;

// Resize, opening settings and pagehide can all request a save. Only actual
// changes to this page's model may write a view or advance a history timestamp.
export function createViewSession(storage,key,readCurrent) {
  let clean, stored=storage.getItem(key);
  function markClean(view) {clean=serializePreferences(view);}

  function rememberLeaving(view) {
    const before=clean && JSON.parse(clean);
    if (before && sameWorld(view,before) && samePosition(view,before) && storage.getItem(key)!==null) return;
    rememberView(storage,key,view);
  }
  function save(view) {
    const snapshot=serializePreferences(view);
    if (snapshot===clean) return;
    let value=view;
    if (clean && storage.getItem(key)!==stored) {
      // A different tab saved while this one was open. Rebase display edits,
      // but respect an explicit navigation to another world on this page.
      const before=JSON.parse(clean), latest=readCurrent();
      if (latest && sameWorld(before,view) && (sameWorld(before,latest) || samePosition(before,view))) {
        value=mergeViewEdits(latest,before,view);
      }
    }
    if (!writePreferences(storage,key,value)) return;
    clean=snapshot;
    // After a merge the visible page still differs from storage. Keep applying
    // only subsequent local edits until the user explicitly changes worlds.
    stored=value===view ? snapshot : undefined;
    rememberView(storage,key,value);
  }
  return {key,markClean,save,rememberLeaving};
}
