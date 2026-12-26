const noticeKey = 'amidst-notice-seen';
const updateKey = 'amidst-update-seen';

export function bindNoticeDialogs({$, prepareUsageNotes, getStorage = () => globalThis.localStorage}) {
  const usage = $('notice-dialog'), update = $('update-dialog');
  const releases = Array.from(update.querySelectorAll(':scope > section'), section => ({
    section,
    // An already cached page can still have the original vX.Y.Z headings alone.
    version: section.dataset.updateVersion ?? section.querySelector('h3')?.textContent.trim().match(/^v(\d+\.\d+\.\d+)$/)?.[1],
  })).filter(release => release.version);
  const currentVersion = releases[0].version;
  let firstVisit = read(noticeKey) !== 'true';
  let confirmedHere = false;

  function read(key) {
    try { return getStorage().getItem(key); } catch { return null; }
  }
  function write(key, value) {
    try { getStorage().setItem(key, value); } catch {}
  }
  function acknowledgeUpdate() {
    confirmedHere = true;
    write(updateKey, currentVersion);
  }
  function showUsage() {
    prepareUsageNotes();
    usage.showModal();
  }
  function showUpdate(lastSeen) {
    // The first release recorded the generator name as its acknowledgement.
    const version = lastSeen === 'rwg2-smooth-1' ? '0.2.0' : lastSeen;
    const readIndex = releases.findIndex(release => release.version === version);
    for (const [index, {section}] of releases.entries()) {
      section.hidden = index > 0 && readIndex >= 0 && index >= readIndex;
    }
    update.showModal();
  }

  usage.addEventListener('close', () => {
    write(noticeKey, 'true');
    if (firstVisit) acknowledgeUpdate();
    firstVisit = false;
  });
  update.addEventListener('close', acknowledgeUpdate);
  $('notice-open').onclick = event => {
    event.preventDefault();
    $('about-dialog').close();
    showUsage();
  };
  $('update-open').onclick = event => {
    event.preventDefault();
    $('about-dialog').close();
    showUpdate(confirmedHere ? currentVersion : read(updateKey));
  };

  if (firstVisit) showUsage();
  else {
    const lastSeen = read(updateKey);
    if (lastSeen !== currentVersion) showUpdate(lastSeen);
  }
}
