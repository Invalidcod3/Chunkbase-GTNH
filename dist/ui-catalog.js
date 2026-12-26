// Keep optional data in the same runtime directory as the importing page.
// Browsers can remember a failed module URL, so retry with a fresh query.
export function catalogLoader(url, read, {load = source => import(source), timeoutMs = 10000} = {}) {
  let request, failures = 0;
  return () => {
    if (!request) {
      const source = new URL(url);
      if (failures) source.searchParams.set('retry', String(failures));
      let timer;
      const timeout = new Promise((_,reject) => {
        timer = setTimeout(() => reject(new Error('Catalog request timed out')),timeoutMs);
      });
      // Late imports must not install their data over a successful retry.
      const imported = Promise.resolve().then(() => load(source));
      request = Promise.race([imported,timeout]).then(read).catch(error => {
        request = undefined;
        failures++;
        throw error;
      }).finally(() => clearTimeout(timer));
    }
    return request;
  };
}
