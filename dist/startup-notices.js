import {createNoticeDiagram} from './notice-diagram.js';
import {initialLanguage,translatePage} from './page-language.js';

const $ = id => document.getElementById(id);
let diagram;
function showUsageNotes() {
  diagram ??= createNoticeDiagram($('notice-diagram'), () => document.documentElement.lang === 'en' ? 'en' : 'zh');
  $('notice-dialog').showModal();
}
export function refreshNoticeLanguage() {
  diagram?.refresh();
}

// The calibrated environment and its saved generator may still be loading.
export let startupGenerator = null;
const generatorSelects = [$('notice-overworld-generator'), $('update-overworld-generator')];
for (const select of generatorSelects) {
  select.onchange = () => {
    startupGenerator = select.value;
    for (const other of generatorSelects) other.value = startupGenerator;
  };
}

const noticeSeenKey = "amidst-notice-seen";
const updateSeenKey = "amidst-update-seen", updateVersion = "0.3.0";
let firstVisitNotice = false;
function acknowledgeUpdate() {
  try { localStorage.setItem(updateSeenKey, updateVersion); } catch {}
}
function showUpdateNotes() {
  let lastSeen = null;
  try { lastSeen = localStorage.getItem(updateSeenKey); } catch {}
  const readV022 = lastSeen === "0.2.2" || lastSeen === updateVersion;
  $("update-v022").hidden = readV022;
  const readV021 = lastSeen === "0.2.1" || readV022;
  $("update-v021").hidden = readV021;
  // v0.2.0 also used a generator-specific acknowledgement before numbered releases.
  $("update-v020").hidden = readV021 || lastSeen === "0.2.0" || lastSeen === "rwg2-smooth-1";
  $("update-dialog").showModal();
}
$("notice-dialog").addEventListener("close", () => {
  try { localStorage.setItem(noticeSeenKey, "true"); } catch {}
  // New visitors receive the usage notes instead of historical update prompts.
  if (firstVisitNotice) acknowledgeUpdate();
  firstVisitNotice = false;
});
$("update-dialog").addEventListener("close", acknowledgeUpdate);
function showStartupNotice() {
  let noticeSeen = false, updateSeen = false;
  try {
    noticeSeen = localStorage.getItem(noticeSeenKey) === "true";
    updateSeen = localStorage.getItem(updateSeenKey) === updateVersion;
  } catch {}
  if (!noticeSeen) {
    firstVisitNotice = true;
    showUsageNotes();
  } else if (!updateSeen) showUpdateNotes();
}
$("notice-open").onclick = (event) => {
  event.preventDefault();
  $("about-dialog").close();
  showUsageNotes();
};
$("update-open").onclick = (event) => {
  event.preventDefault();
  $("about-dialog").close();
  showUpdateNotes();
};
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
showStartupNotice();
