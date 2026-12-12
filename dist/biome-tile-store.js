import {overworldGenerator} from './engine/overworld.js';

// Bump the sampling revision when the native sampler or index semantics change.
// Each record holds at most a 128 x 128 R16 tile. The bound is shared by all
// worlds, tabs and deployments using this database on the same origin.
const databaseName = 'chunkbasenh-biome-tiles-v1';
const maxTiles = 1024;
let connection, pendingWrites = 0;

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
    const timer = setTimeout(()=>resolve(null),1200);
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
      async read(tileKey,length) {
        try {
          const id = await scope, db = id && await database().available;
          if (!db) return null;
          if (clearing) await clearing;
          return await new Promise(resolve => {
            const tx = db.transaction('tiles'), req = tx.objectStore('tiles').get([id,tileKey]);
            req.onsuccess = () => {
              const record = req.result;
              resolve(record?.data instanceof Uint16Array && record.data.length===length &&
                Number.isInteger(record.checksum) && sampleChecksum(record.data,paletteLength)===record.checksum ? record.data : null);
            };
            tx.onabort = req.onerror = () => resolve(null);
          });
        } catch { return null; }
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
