// Large delivery files live in IndexedDB of this browser: localStorage is far too small for 25 MB.
// Only the file's name, type and size sit in the app data. Frontend simulation: nothing is uploaded.
const NAME = 'cfd-files';
const STORE = 'blobs';

function open() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(new Error('idb')); return; }
    const req = indexedDB.open(NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const run = (mode, work) => open().then((db) => new Promise((resolve, reject) => {
  const tx = db.transaction(STORE, mode);
  const result = work(tx.objectStore(STORE));
  tx.oncomplete = () => { db.close(); resolve(result.result); };
  tx.onerror = tx.onabort = () => { db.close(); reject(tx.error || new Error('idb')); };
}));

export const putBlob = (id, blob) => run('readwrite', (s) => s.put(blob, id));
export const getBlob = (id) => run('readonly', (s) => s.get(id));
export const clearBlobs = () => run('readwrite', (s) => s.clear()).catch(() => {});
export const newFileId = () => `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
