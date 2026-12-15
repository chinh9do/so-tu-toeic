// Đồng bộ đám mây bằng Firebase (Auth email/mật khẩu + Firestore).
// Dữ liệu chính vẫn nằm trong IndexedDB trên máy; Firestore là bản chung giữa các thiết bị.
// - Đẩy lên: mỗi thay đổi được ghi vào "outbox" (lưu trên máy) rồi gửi theo lô.
// - Kéo về: lắng nghe các bản ghi có srv (thời điểm máy chủ) mới hơn lần trước.
// - Xung đột: bản ghi nào có "updated" mới hơn thì thắng (theo từng từ / từng thẻ).
import { S, hooks, saveLocal, saveSettings, SYNCED_SETTINGS, lc, dayOfTs } from './store.js';
import * as db from './db.js';
import { FIREBASE_CONFIG } from './firebase-config.js';

const COLS = ['words', 'cards', 'readings', 'notes', 'logdays', 'state'];
let F = null, app = null, auth = null, fs = null, user = null;
let unsubs = [];
let flushTimer = null, flushing = false;
let saveLocalTimer = null;
const listeners = new Set();
export const status = { state: 'off', error: '', email: '', lastSync: null };

export function onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(patch = {}) {
  Object.assign(status, patch);
  status.pending = Object.keys(S.local.outbox || {}).length;
  listeners.forEach((f) => { try { f(status); } catch {} });
}
export const pendingCount = () => Object.keys(S.local.outbox || {}).length;

/* ---------- Config ---------- */
const KEYS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
export function fileConfigValid() { return !!(FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId); }
export function activeConfig() {
  if (fileConfigValid()) return { ...FIREBASE_CONFIG, source: 'file' };
  const c = S.local.fbConfig;
  return c && c.apiKey && c.projectId ? { ...c, source: 'app' } : null;
}
// Accepts the whole snippet copied from the Firebase console
export function parseConfigSnippet(text) {
  const out = {};
  for (const k of KEYS) {
    const m = String(text).match(new RegExp(k + '\\s*["\']?\\s*:\\s*["\']([^"\']+)["\']'));
    if (m) out[k] = m[1].trim();
  }
  if (!out.apiKey || !out.projectId) throw new Error('Không thấy apiKey và projectId. Hãy dán cả khối “const firebaseConfig = { … }” lấy từ Firebase.');
  if (!out.authDomain) out.authDomain = out.projectId + '.firebaseapp.com';
  return out;
}
export async function saveAppConfig(cfg) { await saveLocal({ fbConfig: cfg }); }

/* ---------- Errors ---------- */
export function explain(e) {
  const code = String(e && (e.code || e.message) || e);
  const map = {
    'auth/invalid-credential': 'Sai email hoặc mật khẩu.',
    'auth/wrong-password': 'Sai mật khẩu.',
    'auth/user-not-found': 'Chưa có tài khoản với email này — bấm “Tạo tài khoản”.',
    'auth/email-already-in-use': 'Email này đã có tài khoản — bấm “Đăng nhập”.',
    'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.',
    'auth/invalid-email': 'Email không hợp lệ.',
    'auth/missing-password': 'Nhập mật khẩu.',
    'auth/too-many-requests': 'Thử sai quá nhiều lần. Đợi vài phút rồi thử lại.',
    'auth/network-request-failed': 'Không có mạng hoặc mạng chặn Firebase.',
    'auth/operation-not-allowed': 'Chưa bật đăng nhập Email/Password trong Firebase (bước A2 trong hướng dẫn).',
    'auth/configuration-not-found': 'Chưa bật Authentication trong Firebase (bước A2 trong hướng dẫn).',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'apiKey không đúng. Dán lại cấu hình Firebase.',
    'auth/invalid-api-key': 'apiKey không đúng. Dán lại cấu hình Firebase.',
    'auth/admin-restricted-operation': 'Project đang chặn tạo tài khoản mới (bạn đã tắt đăng ký). Dùng tài khoản đã có.',
    'permission-denied': 'Firestore từ chối truy cập — kiểm tra lại Rules (bước A4 trong hướng dẫn).',
    'failed-precondition': 'Chưa tạo Firestore Database (bước A3 trong hướng dẫn).',
    'not-found': 'Chưa tạo Firestore Database (bước A3 trong hướng dẫn).',
    'unavailable': 'Không kết nối được Firestore — đang offline?',
    'resource-exhausted': 'Đã dùng hết hạn mức miễn phí hôm nay. Ngày mai sẽ tự chạy lại.',
  };
  for (const [k, v] of Object.entries(map)) if (code.includes(k)) return v;
  if (/database .* does not exist|NOT_FOUND/i.test(code)) return map['not-found'];
  return 'Lỗi đồng bộ: ' + code.replace(/^Firebase:\s*/, '').slice(0, 160);
}

/* ---------- Init ---------- */
export async function initSync() {
  hooks.change = enqueue;
  hooks.all = enqueueAll;
  const cfg = activeConfig();
  if (!cfg) { emit({ state: 'unconfigured' }); return; }
  try {
    F = await import('../vendor/firebase.js');
    const { source, ...config } = cfg;
    app = F.getApps().length ? F.getApps()[0] : F.initializeApp(config);
    auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
    fs = F.initializeFirestore(app, { localCache: F.memoryLocalCache(), ignoreUndefinedProperties: true });
  } catch (e) {
    console.error(e);
    emit({ state: 'error', error: 'Không khởi động được Firebase: ' + (e.message || e) });
    return;
  }
  emit({ state: 'signedout' });
  F.onAuthStateChanged(auth, async (u) => {
    stopListeners();
    user = u;
    if (!u) { emit({ state: 'signedout', email: '' }); return; }
    emit({ state: 'syncing', email: u.email, error: '' });
    try {
      if (S.local.syncedUid !== u.uid) await firstMerge();
      startListeners();
      await flush();
    } catch (e) {
      console.error(e);
      emit({ state: 'error', error: explain(e) });
    }
  });
  window.addEventListener('online', () => flush());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flush(); });
}

export async function signIn(email, pass) { await F.signInWithEmailAndPassword(auth, email.trim(), pass); }
export async function signUp(email, pass) { await F.createUserWithEmailAndPassword(auth, email.trim(), pass); }
export async function resetPassword(email) { await F.sendPasswordResetEmail(auth, email.trim()); }
export async function signOutSync() {
  stopListeners();
  await F.signOut(auth);
  await saveLocal({ syncedUid: null, lastSrv: {}, outbox: {} });
  emit({ state: 'signedout', email: '' });
}
export const currentUser = () => user;

/* ---------- Helpers ---------- */
const enc = (id) => encodeURIComponent(id);
const ref = (col, id) => F.doc(fs, 'users', user.uid, col, enc(id));
const colRef = (col) => F.collection(fs, 'users', user.uid, col);
const STORE_OF = { words: 'words', cards: 'cards', readings: 'readings', notes: 'notes' };
function localGet(col, id) {
  if (col === 'words') return S.words.get(id);
  if (col === 'cards') return S.cards.get(id);
  if (col === 'readings') return S.readings.find((r) => r.id === id);
  if (col === 'notes') return S.notes.find((n) => n.id === id);
  return null;
}
function toRemote(col, rec) {
  const o = { ...rec };
  if (col === 'notes' && Array.isArray(o.rows)) { o.rowsJson = JSON.stringify(o.rows); delete o.rows; } // Firestore không lưu mảng lồng nhau
  return o;
}
function fromRemote(col, data) {
  const o = { ...data };
  delete o.srv;
  if (col === 'notes' && typeof o.rowsJson === 'string') { try { o.rows = JSON.parse(o.rowsJson); } catch { o.rows = []; } delete o.rowsJson; }
  return o;
}
function metaPayload() {
  const settings = {};
  for (const k of SYNCED_SETTINGS) settings[k] = S.settings[k];
  const { lastBackup, ...m } = S.meta;
  return { ...m, settings, updated: S.meta.updated || 0 };
}
function scheduleSaveLocal() { clearTimeout(saveLocalTimer); saveLocalTimer = setTimeout(() => saveLocal({}), 400); }

/* ---------- Outbox ---------- */
function enqueue(key) {
  if (!S.local.syncedUid) return; // thiết bị chưa liên kết tài khoản: lần đăng nhập đầu sẽ gộp toàn bộ
  if (!S.local.outbox) S.local.outbox = {};
  S.local.outbox[key] = 1;
  scheduleSaveLocal();
  emit();
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 1200);
}
function enqueueAll() {
  if (!S.local.syncedUid) return;
  for (const w of S.words.values()) S.local.outbox['words/' + w.id] = 1;
  for (const c of S.cards.values()) if (c.updated) S.local.outbox['cards/' + c.id] = 1;
  for (const r of S.readings) S.local.outbox['readings/' + r.id] = 1;
  for (const n of S.notes) S.local.outbox['notes/' + n.id] = 1;
  for (const d of new Set(S.logs.map((l) => dayOfTs(l.ts)))) S.local.outbox['logday/' + d] = 1;
  S.local.outbox['state/meta'] = 1;
  scheduleSaveLocal(); emit();
  clearTimeout(flushTimer); flushTimer = setTimeout(flush, 500);
}

function opsFor(key) {
  const [col, ...rest] = key.split('/');
  const id = rest.join('/');
  const srv = F.serverTimestamp();
  if (col === 'state') return [{ ref: ref('state', 'meta'), data: { ...metaPayload(), srv }, merge: false }];
  if (col === 'logday') {
    const entries = {};
    for (const l of S.logs) if (dayOfTs(l.ts) === id) entries[l.id] = { cardId: l.cardId, kind: l.kind, rating: l.rating, ts: l.ts, wasNew: !!l.wasNew, state: l.state ?? null };
    return [{ ref: ref('logdays', id), data: { day: id, entries, srv }, merge: true }];
  }
  if (col === 'logdel') {
    const [day, logId] = id.split('/');
    return [{ ref: ref('logdays', day), data: { entries: { [logId]: F.deleteField() }, srv }, merge: true }];
  }
  if (!STORE_OF[col]) return [];
  const rec = localGet(col, id);
  if (rec) return [{ ref: ref(col, id), data: { ...toRemote(col, rec), srv }, merge: false }];
  return [{ ref: ref(col, id), data: { id, deleted: true, updated: Date.now(), srv }, merge: false }];
}

export async function flush() {
  if (!user || flushing || !F) return;
  const keys = Object.keys(S.local.outbox || {});
  if (!keys.length) { emit({ state: 'synced', lastSync: Date.now() }); return; }
  if (!navigator.onLine) { emit({ state: 'offline' }); return; }
  flushing = true;
  emit({ state: 'syncing' });
  try {
    for (let i = 0; i < keys.length; i += 200) {
      const chunk = keys.slice(i, i + 200);
      const batch = F.writeBatch(fs);
      let n = 0;
      for (const k of chunk) for (const op of opsFor(k)) { batch.set(op.ref, op.data, op.merge ? { merge: true } : undefined); n++; }
      if (n) await withTimeout(batch.commit(), 25000);
      for (const k of chunk) delete S.local.outbox[k];
      await saveLocal({});
    }
    emit({ state: 'synced', lastSync: Date.now(), error: '' });
  } catch (e) {
    console.error(e);
    emit({ state: navigator.onLine ? 'error' : 'offline', error: navigator.onLine ? explain(e) : '' });
  } finally {
    flushing = false;
    if (Object.keys(S.local.outbox).length && status.state === 'synced') { clearTimeout(flushTimer); flushTimer = setTimeout(flush, 1000); }
  }
}
function withTimeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('Hết thời gian chờ máy chủ'), { code: 'unavailable' })), ms))]);
}

/* ---------- Applying remote data ---------- */
async function applyRemote(col, docs) {
  const ops = [];
  let changed = false;
  for (const d of docs) {
    const data = d.data;
    if (col === 'state') {
      if ((data.updated || 0) > (S.meta.updated || 0)) {
        const { settings = {}, srv, ...m } = data;
        const order = [...(m.topicOrder || [])];
        for (const t of S.meta.topicOrder || []) if (!order.includes(t)) order.push(t);
        const readDone = [...new Set([...(m.readDone || []), ...(S.meta.readDone || [])])];
        const clearedDays = [...new Set([...(m.clearedDays || []), ...(S.meta.clearedDays || [])])].sort().slice(-60);
        Object.assign(S.meta, m, { topicOrder: order, readDone, clearedDays, lastBackup: S.meta.lastBackup });
        if (!Array.isArray(S.meta.goalHistory) || !S.meta.goalHistory.length) S.meta.goalHistory = [{ from: dayOfTs(Date.now()), goal: S.settings.dailyGoal }];
        ops.push({ store: 'kv', op: 'put', value: { key: 'meta', value: S.meta } });
        const sp = {};
        for (const k of SYNCED_SETTINGS) if (k in settings && settings[k] !== S.settings[k]) sp[k] = settings[k];
        if (Object.keys(sp).length) await saveSettings(sp, { fromSync: true });
        changed = true;
      }
      continue;
    }
    if (col === 'logdays') {
      const have = new Set(S.logs.map((l) => l.id));
      for (const [lid, e] of Object.entries(data.entries || {})) {
        if (have.has(lid) || !e) continue;
        const log = { id: lid, ...e };
        S.logs.push(log);
        ops.push({ store: 'logs', op: 'put', value: log });
        changed = true;
      }
      continue;
    }
    const id = data.id || decodeURIComponent(d.id);
    const local = localGet(col, id);
    const pendingLocal = S.local.outbox[col + '/' + id];
    if (data.deleted) {
      if (local && (local.updated || 0) <= (data.updated || 0) && !pendingLocal) {
        ops.push({ store: col, op: 'delete', key: id });
        removeLocal(col, id);
        changed = true;
      }
      continue;
    }
    if (!local || (data.updated || 0) > (local.updated || 0)) {
      if (pendingLocal && local && (local.updated || 0) >= (data.updated || 0)) continue;
      const rec = fromRemote(col, data);
      ops.push({ store: col, op: 'put', value: rec });
      putLocal(col, rec);
      changed = true;
    }
  }
  if (ops.length) await db.batch(ops);
  if (changed) {
    S.logs.sort((a, b) => a.ts - b.ts);
    window.dispatchEvent(new CustomEvent('sotu:data'));
  }
}
function putLocal(col, rec) {
  if (col === 'words') S.words.set(rec.id, rec);
  else if (col === 'cards') S.cards.set(rec.id, rec);
  else if (col === 'readings') { const i = S.readings.findIndex((x) => x.id === rec.id); i >= 0 ? (S.readings[i] = rec) : S.readings.push(rec); }
  else if (col === 'notes') { const i = S.notes.findIndex((x) => x.id === rec.id); i >= 0 ? (S.notes[i] = rec) : S.notes.push(rec); }
}
function removeLocal(col, id) {
  if (col === 'words') S.words.delete(id);
  else if (col === 'cards') S.cards.delete(id);
  else if (col === 'readings') S.readings = S.readings.filter((x) => x.id !== id);
  else if (col === 'notes') S.notes = S.notes.filter((x) => x.id !== id);
}

/* ---------- Listeners (incremental pull) ---------- */
function startListeners() {
  stopListeners();
  for (const col of COLS) {
    const since = S.local.lastSrv?.[col] || 0;
    const q = since ? F.query(colRef(col), F.where('srv', '>=', F.Timestamp.fromMillis(since))) : colRef(col);
    const un = F.onSnapshot(q, async (snap) => {
      const docs = [];
      let max = S.local.lastSrv?.[col] || 0;
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') continue;
        if (ch.doc.metadata.hasPendingWrites) continue;
        const data = ch.doc.data();
        if (data.srv && data.srv.toMillis) max = Math.max(max, data.srv.toMillis());
        docs.push({ id: ch.doc.id, data });
      }
      if (window.__syncDebug) console.log('[sync] snapshot', col, docs.length, docs.map((d) => d.id).slice(0, 5).join(','));
      try { if (docs.length) await applyRemote(col, docs); } catch (e) { console.error(e); }
      if (max > (S.local.lastSrv?.[col] || 0)) { S.local.lastSrv = { ...S.local.lastSrv, [col]: max }; scheduleSaveLocal(); }
      if (!flushing && !pendingCount()) emit({ state: 'synced', lastSync: Date.now(), error: '' });
    }, (err) => { console.error(err); emit({ state: 'error', error: explain(err) }); });
    unsubs.push(un);
  }
}
function stopListeners() { unsubs.forEach((u) => { try { u(); } catch {} }); unsubs = []; }

/* ---------- First sign-in on this device: merge both sides ---------- */
async function firstMerge() {
  const remote = {};
  let maxSrv = {};
  for (const col of COLS) {
    const snap = await F.getDocs(colRef(col));
    remote[col] = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
    maxSrv[col] = Math.max(0, ...remote[col].map((d) => (d.data.srv && d.data.srv.toMillis ? d.data.srv.toMillis() : 0)));
  }
  // 1) The same word added separately on two devices: keep the cloud copy, carry over the better progress
  const remoteWordsByText = new Map();
  for (const d of remote.words) if (!d.data.deleted && d.data.word) remoteWordsByText.set(lc(d.data.word), d.data);
  const remoteCards = new Map(remote.cards.map((d) => [d.data.id || decodeURIComponent(d.id), d.data]));
  const dropOps = [];
  for (const w of [...S.words.values()]) {
    const rw = remoteWordsByText.get(lc(w.word));
    if (!rw || rw.id === w.id) continue;
    const myCard = S.cards.get('w:' + w.id);
    const theirCard = remoteCards.get('w:' + rw.id);
    if (myCard && (!theirCard || (myCard.fsrs?.reps || 0) > (theirCard.fsrs?.reps || 0))) {
      const moved = { ...myCard, id: 'w:' + rw.id, refId: rw.id, updated: Date.now() };
      S.cards.set(moved.id, moved);
      dropOps.push({ store: 'cards', op: 'put', value: moved });
      S.local.outbox['cards/' + moved.id] = 1;
    }
    // merge examples / own sentences into the cloud word
    const merged = { ...rw, examples: [...new Set([...(rw.examples || []), ...w.examples])], own: [...new Set([...(rw.own || []), ...w.own])] };
    if (merged.examples.length !== (rw.examples || []).length || merged.own.length !== (rw.own || []).length) {
      merged.updated = Date.now();
      S.words.set(rw.id, fromRemote('words', merged));
      dropOps.push({ store: 'words', op: 'put', value: fromRemote('words', merged) });
      S.local.outbox['words/' + rw.id] = 1;
    }
    S.words.delete(w.id);
    if (myCard) { S.cards.delete(myCard.id); dropOps.push({ store: 'cards', op: 'delete', key: myCard.id }); }
    dropOps.push({ store: 'words', op: 'delete', key: w.id });
  }
  if (dropOps.length) await db.batch(dropOps);

  // 2) Logs used numeric ids before sync existed → give them unique ids
  const fix = S.logs.filter((l) => typeof l.id !== 'string');
  if (fix.length) {
    const ops = [];
    for (const l of fix) { ops.push({ store: 'logs', op: 'delete', key: l.id }); l.id = 'm' + l.id + '-' + Math.random().toString(36).slice(2, 8); ops.push({ store: 'logs', op: 'put', value: l }); }
    await db.batch(ops);
  }

  // 3) Pull everything newer from the cloud (applyRemote keeps the newer side)
  for (const col of COLS) await applyRemote(col, remote[col]);

  // 4) Push everything that is newer or missing in the cloud
  const remoteIndex = {};
  for (const col of ['words', 'cards', 'readings', 'notes']) remoteIndex[col] = new Map(remote[col].map((d) => [d.data.id || decodeURIComponent(d.id), d.data]));
  for (const w of S.words.values()) { const r = remoteIndex.words.get(w.id); if (!r || (w.updated || 0) > (r.updated || 0)) S.local.outbox['words/' + w.id] = 1; }
  for (const c of S.cards.values()) { if (!c.updated) continue; const r = remoteIndex.cards.get(c.id); if (!r || c.updated > (r.updated || 0)) S.local.outbox['cards/' + c.id] = 1; }
  for (const x of S.readings) { const r = remoteIndex.readings.get(x.id); if (!r || (x.updated || 0) > (r.updated || 0)) S.local.outbox['readings/' + x.id] = 1; }
  for (const x of S.notes) { const r = remoteIndex.notes.get(x.id); if (!r || (x.updated || 0) > (r.updated || 0)) S.local.outbox['notes/' + x.id] = 1; }
  const remoteLogIds = new Set(remote.logdays.flatMap((d) => Object.keys(d.data.entries || {})));
  for (const l of S.logs) if (!remoteLogIds.has(l.id)) S.local.outbox['logday/' + dayOfTs(l.ts)] = 1;
  const rm = remote.state.find((d) => decodeURIComponent(d.id) === 'meta');
  if (!rm || (S.meta.updated || 0) >= (rm.data.updated || 0)) S.local.outbox['state/meta'] = 1;

  await saveLocal({ syncedUid: user.uid, lastSrv: maxSrv });
  window.dispatchEvent(new CustomEvent('sotu:data'));
}

export async function syncNow() {
  if (!user) return;
  stopListeners();
  startListeners();
  await flush();
}
