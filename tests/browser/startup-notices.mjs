function checkReleaseContent(dialog) {
  const sections = [...dialog.querySelectorAll('[data-update-version]')];
  const versions = sections.map(section=>section.dataset.updateVersion);
  const section = version => sections[versions.indexOf(version)];
  const release = section('0.3.0');
  if (versions.slice(versions.indexOf('0.3.1')).join(',') !== '0.3.1,0.3.0,0.2.2,0.2.1,0.2.0'
      || sections.some(s=>s.querySelector('h3')?.textContent !== 'v'+s.dataset.updateVersion))
    throw Error('Release history versions and headings are out of order');
  const images = [...release.querySelectorAll('img')].map(img=>img.getAttribute('src'));
  if (images.join(',') !== './assets/releases/v0.3.0/map-context-menu.png,./assets/releases/v0.3.0/ore-verification.png'
      || !release.querySelector('strong[data-i18n="updateV030Ranking"]')) throw Error('Missing v0.3.0 verification examples');
  const controls = dialog.querySelectorAll('#update-overworld-generator');
  if (controls.length !== 1 || controls[0].closest('section')
      || !(sections.at(-1).compareDocumentPosition(controls[0]) & Node.DOCUMENT_POSITION_FOLLOWING))
    throw Error('The generator selector must follow the release history');
  if (!section('0.2.2').textContent.includes('已支持2.9.1的世界生成。')
      || !section('0.2.1').textContent.includes('冻结渲染：') || !section('0.2.1').textContent.includes('智能底图筛选：')
      || !section('0.2.0').querySelector('[data-i18n="updateRwg2Features"]')) throw Error('Missing historical release notes');
}

// Use the real dialogs and form submissions, including the early entry before app.js arrives.
export async function checkStartupNotices(frame, until) {
  const app = frame.contentWindow;
  const byId = id => frame.contentDocument.getElementById(id);
  const usage = () => byId('notice-dialog');
  const update = () => byId('update-dialog');
  const noticeKey = 'amidst-notice-seen', updateKey = 'amidst-update-seen';
  async function confirm(dialog) {
    const closed = new Promise(resolve => dialog.addEventListener('close',resolve,{once:true}));
    dialog.querySelector('form[method="dialog"] button').click();
    await closed;
  }
  async function reloadWhen(label, ready) {
    const previous = frame.contentDocument;
    app.location.reload();
    await until(label, () => frame.contentDocument !== previous && ready());
  }
  function reopen(id) {
    byId('about-open').click();
    byId(id+'-open').click();
    if (byId('about-dialog').open || !byId(id+'-dialog').open) throw Error('Information link failed to open '+id);
  }
  const hasVisibleHistory = () => !!update().querySelector('.update-history:not([hidden])');
  await until('first usage notice before app.js', () => usage()?.open);
  if (byId('seed-form').onsubmit || update().open || app.localStorage.getItem(noticeKey) || app.localStorage.getItem(updateKey))
    throw Error('First visit was acknowledged before the user closed the notice');
  byId('notice-overworld-generator').value = 'rwg2-smooth';
  byId('notice-overworld-generator').dispatchEvent(new app.Event('change'));
  if (byId('update-overworld-generator').value !== 'rwg2-smooth') throw Error('Early generator selectors diverged');
  await confirm(usage());
  checkReleaseContent(update());
  const current = update().querySelector('[data-update-version]').dataset.updateVersion;
  if (app.localStorage.getItem(noticeKey) !== 'true' || app.localStorage.getItem(updateKey) !== current)
    throw Error('First-visit confirmation did not acknowledge the usage notes and current release');

  reopen('update');
  const cacheKey = 'amidst-map-disk-cache-v1';
  const updateCache = byId('update-map-disk-cache');
  if (updateCache.type !== 'checkbox' || !updateCache.checked)
    throw Error('The update dialog must offer the enabled disk cache checkbox by default');
  updateCache.labels[0].click();
  if (updateCache.checked || byId('map-disk-cache').checked || app.localStorage.getItem(cacheKey) !== 'off')
    throw Error('The early update dialog failed to disable and save the disk cache preference');
  await confirm(update());

  const panel = byId('filter-panel');
  const panelWidth = () => panel.getBoundingClientRect().width;
  if (!panel.hasAttribute('data-initializing') || panelWidth() !== 0)
    throw Error('The narrow sidebar occupied space before map startup');
  await fetch('/start-map',{method:'POST'});
  const mapReady = () => byId('map-loading')?.hidden;
  await until('map with early generator choice',mapReady);
  const reopenSidebar = byId('sidebar-reopen'), toggleSidebar = byId('sidebar-toggle');
  if (panel.hasAttribute('data-initializing') || !panel.inert || panelWidth() !== 0 || reopenSidebar.inert)
    throw Error('The narrow sidebar did not start collapsed');
  reopenSidebar.focus();
  reopenSidebar.click();
  await until('expanded narrow sidebar', () => panelWidth() > 200);
  if (panel.inert || toggleSidebar.getAttribute('aria-expanded') !== 'true' || frame.contentDocument.activeElement !== toggleSidebar)
    throw Error('Opening the narrow sidebar did not restore its controls and focus');
  toggleSidebar.click();
  await until('collapsed narrow sidebar', () => panelWidth() === 0);
  if (!panel.inert || toggleSidebar.getAttribute('aria-expanded') !== 'false' || frame.contentDocument.activeElement !== reopenSidebar)
    throw Error('Closing the narrow sidebar did not restore the reopen control');
  reopenSidebar.click();
  const selector = byId('overworld-generator');
  byId('settings-open').click();
  const settings = byId('settings-dialog'), history = byId('seed-history');
  const rect = element => element.getBoundingClientRect();
  if ([history,selector].some(select => rect(select).top < rect(select.previousElementSibling).bottom)
      || rect(history).top <= rect(settings.querySelector('.dialog-heading')).bottom
      || settings.scrollWidth > settings.clientWidth)
    throw Error('Narrow settings controls overlap their labels or overflow the dialog');
  frame.width = '1024';
  await until('desktop settings layout', () => app.innerWidth === 1024);
  if (Math.abs(rect(history).left - rect(selector).left) > 1
      || app.getComputedStyle(history).backgroundColor !== app.getComputedStyle(selector).backgroundColor)
    throw Error('The desktop settings selectors no longer share a column and palette');
  settings.close();
  if (selector.value !== 'rwg2-smooth') throw Error('Map startup lost the generator selected in the notice');
  selector.value = 'rwg2-smooth-291';
  selector.dispatchEvent(new app.Event('change'));
  app.localStorage.setItem(updateKey,'0.2.1');
  reopen('notice');
  await confirm(usage());
  if (app.localStorage.getItem(updateKey) !== '0.2.1') throw Error('Manual usage notes acknowledged an unread update');

  const unread = () => update()?.open && mapReady();
  await reloadWhen('unread update on return',unread);
  if (usage().open || byId('update-v022').hidden || !byId('update-v021').hidden || !byId('update-v020').hidden
      || app.localStorage.getItem(updateKey) !== '0.2.1')
    throw Error('Returning visitor saw the wrong history or the update was acknowledged on opening');
  await reloadWhen('unconfirmed update after reload',unread);
  const proto = app.Storage.prototype, setItem = proto.setItem;
  try {
    proto.setItem = function(key,value) {
      if (key === updateKey) throw new app.DOMException('Storage unavailable','QuotaExceededError');
      return setItem.call(this,key,value);
    };
    await confirm(update());
    reopen('update');
    if (hasVisibleHistory()) throw Error('Reopening a confirmed update with storage blocked showed read history again');
    await confirm(update());
  } finally { proto.setItem = setItem; }
  await reloadWhen('unpersisted update on the next visit',unread);
  app.localStorage.setItem(updateKey,'0.3.0');
  await reloadWhen('update after v0.3.0',unread);
  if (byId('update-v030').hidden !== true || update().querySelector('[data-update-version="0.3.1"]').hidden)
    throw Error('Upgrading from v0.3.0 should show v0.3.1 and hide the read release');
  if (byId('update-map-disk-cache').checked || byId('map-disk-cache').checked)
    throw Error('Map startup or reload reset the disk cache setting selected in the early dialog');
  await confirm(update());
  if (app.localStorage.getItem(updateKey) !== current) throw Error('Update confirmation was not saved');
  await reloadWhen('acknowledged visit',mapReady);
  if (usage().open || update().open) throw Error('Acknowledged visitor received another startup prompt');
  byId('settings-open').click();
  byId('map-disk-cache').click();
  byId('settings-dialog').close();
  reopen('update');
  if (!byId('update-map-disk-cache').checked || app.localStorage.getItem(cacheKey) !== 'on')
    throw Error('The update dialog did not reflect the change made in Settings');
  if (hasVisibleHistory()) throw Error('Reopening the current release included previously read history');
  await confirm(update());
}
