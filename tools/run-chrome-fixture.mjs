import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

// Run one loopback fixture with a fresh profile, independently of an open browser.
export async function runChromeFixture(server, route, result, timeoutMs = 150_000, {flags = [], onSpawn} = {}) {
  const tempRoot = path.resolve(tmpdir());
  const profile = await mkdtemp(path.join(tempRoot, 'gtnh-chrome-'));
  let browser, timer;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const chrome = process.env.RWG_TEST_CHROME || (process.platform === 'win32'
      ? path.join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe') : 'google-chrome');
    browser = spawn(chrome, ['--headless=new', '--no-first-run', '--disable-background-networking',
      '--disable-background-timer-throttling', '--window-size=1280,900', ...flags, '--user-data-dir='+profile,
      'http://127.0.0.1:'+server.address().port+route], {stdio:'ignore', windowsHide:true});
    onSpawn?.(browser.pid);
    const stopped = new Promise((_, reject) => {
      browser.once('error', reject);
      browser.once('exit', code => reject(new Error('Chrome exited before completing '+route+' ('+code+')')));
      timer = setTimeout(() => reject(new Error('Chrome timed out on '+route)), timeoutMs);
    });
    return await Promise.race([result, stopped]);
  } finally {
    clearTimeout(timer);
    if (browser?.pid && browser.exitCode === null && !browser.signalCode) {
      const exit = once(browser, 'exit');
      browser.kill();
      await exit;
    }
    server.closeAllConnections();
    server.close();
    if (path.dirname(profile) === tempRoot && path.basename(profile).startsWith('gtnh-chrome-')) {
      await rm(profile, {recursive:true, force:true, maxRetries:5, retryDelay:200});
    }
  }
}
