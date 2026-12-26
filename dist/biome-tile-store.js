import {overworldGenerator} from './engine/overworld.js';

// Bump the sampling revision when the native sampler or index semantics change.
// Each record holds at most a 128 x 128 R16 tile. The bound is shared by all
// worlds, tabs and deployments using this database on the same origin.
const databaseName = 'chunkbasenh-biome-tiles-v1';
const maxTiles = 1024, readTimeoutMs = 1200;
let connection, pendingWrites = 0, stalledRead;

function database() {
  if (connection) return connection;
  const ready = new Promise(resolve => {
    let request;
    try { request = indexedDB.open(databaseName,1); }
    catch { resolve(null); return; }
    request.onupgradeneeded = () => {
      request.result.createObjectStore('tiles').createIndex('written','written');
    };
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
  });
  // All tiles share one deadline. A later success enables subsequent reads and writes.
  const available = new Promise(resolve => {
    const timer = setTimeout(()=>resolve(null),readTimeoutMs);
    ready.then(db=>{
      clearTimeout(timer);
      connection.available = ready;
      resolve(db);
    });
  });
  return connection = {ready,available};
}

async function fingerprint(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
}

// Fold each 16-bit palette index into a checksum. Reject undeclared indices too.
function sampleChecksum(data,paletteLength) {
  let hash = 2166136261;
  for (let i=0;i<data.length;i++) {
    if (data[i]>=paletteLength) return null;
    hash = Math.imul(hash ^ data[i],16777619);
  }
  return hash >>> 0;
}

export function tileStorageForInstallation({directory,build,packs,palette}) {
  // Without a calibrated provider identity the same URL can serve different samples.
  if (!globalThis.crypto?.subtle || !build || packs.some(p=>typeof p.environmentId!=='string' || !p.environmentId)) return null;
  const samplingPacks = packs.map(({workerBiomeFields,...pack})=>pack);
  const identity = fingerprint([1,directory,build,samplingPacks,palette]).catch(()=>null);
  const paletteLength = palette.length;
  return (seed,dimension,config) => {
    const dimensionId = config.dimensionIds?.[dimension] ?? null;
    const generator = dimension==='overworld' ? overworldGenerator(config) : null;
    const scope = identity.then(id=>id && fingerprint([id,seed,dimension,dimensionId,generator])).catch(()=>null);
    const readers = new Set();
    let clearing;
    return {
      clear() {
        clearing = scope.then(async id => {
          const db = id && await database().ready;
          if (!db) return;
          await new Promise((resolve,reject)=>{
            const tx = db.transaction('tiles','readwrite');
            tx.objectStore('tiles').delete(IDBKeyRange.bound([id],[id,[]]));
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error);
          });
        }).catch(()=>{});
      },
      cancelReads() {
        for (const cancel of readers) cancel();
      },
      async read(tileKey,length,signal) {
        if (signal?.aborted || stalledRead) return null;
        let tx, done = false;
        async function lookup() {
          const id = await scope;
          if (!id || done) return null;
          const db = await database().available;
          if (!db || done) return null;
          if (clearing) await clearing;
          if (done) return null;
          const record = await new Promise((resolve,reject) => {
            tx = db.transaction('tiles');
            const req = tx.objectStore('tiles').get([id,tileKey]);
            tx.oncomplete = () => resolve(req.result);
            tx.onabort = req.onerror = () => reject(tx.error);
          });
          return !done && record?.data instanceof Uint16Array && record.data.length===length &&
            Number.isInteger(record.checksum) && sampleChecksum(record.data,paletteLength)===record.checksum ? record.data : null;
        }
        // One deadline covers hashing, opening, clearing and the read transaction.
        // A blocked writer affects all tiles. Skip further waits until a late
        // lookup settles, but never use its result after live sampling starts.
        const pending = lookup().catch(()=>null);
        return new Promise(resolve => {
          function finish(data) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            signal?.removeEventListener('abort',cancel);
            readers.delete(cancel);
            resolve(data);
          }
          function cancel() {
            finish(null);
            try { tx?.abort(); } catch { /* Already completed. */ }
          }
          const timer = setTimeout(()=>{
            stalledRead ??= pending;
            finish(null);
          },readTimeoutMs);
          readers.add(cancel);
          signal?.addEventListener('abort',cancel,{once:true});
          pending.then(data=>{
            if (stalledRead===pending) stalledRead = undefined;
            finish(data);
          });
        });
      },
      async write(tileKey,data) {
        if (!(data instanceof Uint16Array) || data.length>128*128 || !data.length || pendingWrites>=8) return;
        pendingWrites++;
        try {
          const id = await scope, db = id && await database().available;
          if (!db) return;
          if (clearing) await clearing;
          const checksum = sampleChecksum(data,paletteLength);
          if (checksum===null) return;
          await new Promise((resolve,reject) => {
            const tx = db.transaction('tiles','readwrite'), store = tx.objectStore('tiles');
            // A typed-array slice can reference a much larger transferred buffer.
            const compact = data.byteLength===data.buffer.byteLength ? data : data.slice();
            store.put({data:compact,checksum,written:Date.now()},[id,tileKey]);
            const count = store.count();
            count.onsuccess = () => {
              if (count.result<=maxTiles) return;
              const oldest = store.index('written').openKeyCursor();
              oldest.onsuccess = () => { if (oldest.result) store.delete(oldest.result.primaryKey); };
            };
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error);
          });
        } catch { /* Private mode, quota and eviction must leave live sampling available. */ }
        finally { pendingWrites--; }
      },
    };
  };
}
