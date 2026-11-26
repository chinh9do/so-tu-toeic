// Minimal IndexedDB wrapper. Every call runs in its own transaction and never
// awaits non-IDB work inside a transaction (Safari auto-commits otherwise).
const DB_NAME = 'so-tu-toeic';
const DB_VERSION = 1;
export const STORES = ['words', 'cards', 'logs', 'readings', 'notes', 'kv'];
let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('Trình duyệt không hỗ trợ IndexedDB')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('words')) db.createObjectStore('words', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('cards')) db.createObjectStore('cards', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('logs')) db.createObjectStore('logs', { keyPath: 'id', autoIncrement: true });
      if (!db.objectStoreNames.contains('readings')) db.createObjectStore('readings', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('notes')) db.createObjectStore('notes', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      // Safari can drop the connection when the app is suspended for long; reopen lazily.
      db.onclose = () => { dbPromise = null; };
      resolve(db);
    };
    req.onerror = () => { dbPromise = null; reject(req.error); };
    req.onblocked = () => reject(new Error('Cơ sở dữ liệu đang bị khoá bởi một tab khác'));
  });
  return dbPromise;
}

function run(storeNames, mode, body) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    let tx;
    try { tx = db.transaction(storeNames, mode); }
    catch (e) { dbPromise = null; reject(e); return; }
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Giao dịch bị huỷ'));
    result = body(tx);
  }));
}

function reqValue(req, setter) { req.onsuccess = () => setter(req.result); }

export function getAll(store) {
  let out = [];
  return run([store], 'readonly', (tx) => { reqValue(tx.objectStore(store).getAll(), (v) => { out = v; }); }).then(() => out);
}
export function get(store, key) {
  let out;
  return run([store], 'readonly', (tx) => { reqValue(tx.objectStore(store).get(key), (v) => { out = v; }); }).then(() => out);
}
export function put(store, value) {
  let key;
  return run([store], 'readwrite', (tx) => { reqValue(tx.objectStore(store).put(value), (k) => { key = k; }); }).then(() => key);
}
export function del(store, key) {
  return run([store], 'readwrite', (tx) => { tx.objectStore(store).delete(key); });
}
// ops: [{store, op:'put'|'delete'|'clear', value?, key?}] — one atomic transaction
export function batch(ops) {
  const names = [...new Set(ops.map((o) => o.store))];
  if (!names.length) return Promise.resolve();
  return run(names, 'readwrite', (tx) => {
    for (const o of ops) {
      const s = tx.objectStore(o.store);
      if (o.op === 'put') s.put(o.value);
      else if (o.op === 'delete') s.delete(o.key);
      else if (o.op === 'clear') s.clear();
    }
  });
}
