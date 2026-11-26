import { loadAll, syncGrammarCards, S } from './store.js';
import { grammarCards } from './data/grammar.js';
import { toast, goBack, closeAllSheets, hasOpenSheet, esc } from './ui.js';
import { isNative, onAndroidBack, exitApp, scheduleReminder } from './native.js';
import { stop as stopSpeech } from './tts.js';

export const APP_VERSION = '1.0.0';
const app = document.getElementById('app');

const ROUTES = [
  [/^\/?$|^\/home$/, 'home'],
  [/^\/words$/, 'words'],
  [/^\/word\/([^/]+)$/, 'detail', ['id']],
  [/^\/edit$/, 'edit'],
  [/^\/edit\/([^/]+)$/, 'edit', ['id']],
  [/^\/review$/, 'review'],
  [/^\/practice$/, 'practice'],
  [/^\/reading$/, 'readingList'],
  [/^\/reading\/new$/, 'readingEdit'],
  [/^\/reading\/([^/]+)\/edit$/, 'readingEdit', ['id']],
  [/^\/reading\/([^/]+)$/, 'reader', ['id']],
  [/^\/import$/, 'import'],
  [/^\/settings$/, 'settings'],
  [/^\/sync$/, 'sync'],
  [/^\/lessons$/, 'lessons'],
  [/^\/lessons\/(\d+)$/, 'lessons', ['idx']],
  [/^\/toeic$/, 'toeic'],
  [/^\/toeic\/(.+)$/, 'toeic', ['sub']],
  [/^\/grammar$/, 'grammar'],
  [/^\/grammar\/(.+)$/, 'grammar', ['sub']],
];
const LOADERS = {
  home: () => import('./views/home.js'),
  words: () => import('./views/words.js'),
  detail: () => import('./views/detail.js'),
  edit: () => import('./views/edit.js'),
  review: () => import('./views/review.js'),
  practice: () => import('./views/practice.js'),
  readingList: () => import('./views/reading.js').then((m) => ({ render: m.renderList })),
  reader: () => import('./views/reading.js').then((m) => ({ render: m.renderReader })),
  readingEdit: () => import('./views/reading.js').then((m) => ({ render: m.renderEdit })),
  import: () => import('./views/import.js'),
  settings: () => import('./views/settings.js'),
  sync: () => import('./views/sync.js'),
  lessons: () => import('./views/lessons.js'),
  toeic: () => import('./views/toeic.js'),
  grammar: () => import('./views/grammar.js'),
};

window.__navStack = [];
let cleanup = null;
let renderToken = 0;

function parseHash() {
  const raw = decodeURIComponent((location.hash || '#/home').slice(1));
  const [path, qs = ''] = raw.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs));
  for (const [re, name, keys = []] of ROUTES) {
    const m = path.match(re);
    if (m) return { name, params: Object.fromEntries(keys.map((k, i) => [k, m[i + 1]])), query, path };
  }
  return { name: 'home', params: {}, query, path };
}

function trackStack() {
  const h = location.hash || '#/home';
  const st = window.__navStack;
  if (st.length >= 2 && st[st.length - 2] === h) st.pop();
  else if (st[st.length - 1] !== h) st.push(h);
  if (st.length > 50) st.splice(0, st.length - 50);
}

async function route() {
  trackStack();
  closeAllSheets();
  stopSpeech();
  const token = ++renderToken;
  try { cleanup?.(); } catch {}
  cleanup = null;
  const r = parseHash();
  try {
    const mod = await LOADERS[r.name]();
    if (token !== renderToken) return;
    const res = await mod.render(app, r.params, r.query);
    if (token !== renderToken) { try { res?.(); } catch {} return; }
    cleanup = typeof res === 'function' ? res : null;
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="screen no-tabbar"><main class="scroll"><div class="empty"><h2>Có lỗi khi mở màn hình này</h2><p class="small">${esc(e.message || e)}</p><a class="btn" href="#/home">Về trang chủ</a></div></main></div>`;
  }
}

// Global delegation: back buttons, Enter/Space on role=button
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-back]');
  if (b) { e.preventDefault(); goBack(b.dataset.back || '#/home'); }
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role="button"]')) { e.preventDefault(); e.target.click(); }
});
// iOS: enables :active styles on touch
document.addEventListener('touchstart', () => {}, { passive: true });

onAndroidBack(() => {
  if (hasOpenSheet()) { closeAllSheets(); return; }
  if (window.__navStack.length > 1) history.back();
  else exitApp();
});

/* ---------- Service worker (PWA) ---------- */
function registerSW() {
  if (isNative || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => toast('Có phiên bản mới của ứng dụng', { action: 'Cập nhật', onAction: () => w.postMessage('skipWaiting'), duration: 15000 });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
    // check for updates whenever the app comes back to the foreground
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch((e) => console.warn('SW', e));
  // Reload only when an update replaces an existing worker — not on the very first install
  // (otherwise the first visit would reload itself while the user is typing).
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}

async function boot() {
  try {
    await loadAll();
    await syncGrammarCards(grammarCards());
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="screen no-tabbar"><main class="scroll"><div class="empty"><h2>Không mở được dữ liệu trên máy</h2><p class="small">${esc(e.message || e)}</p><p class="small">Nếu đang dùng chế độ duyệt riêng tư (Private), hãy mở bằng tab thường hoặc từ biểu tượng trên Màn hình chính.</p><button class="btn" onclick="location.reload()">Thử lại</button></div></main></div>`;
    return;
  }
  if (navigator.storage?.persist) navigator.storage.persisted().then((p) => { if (!p && S.words.size) navigator.storage.persist().catch(() => {}); }).catch(() => {});
  if (isNative && S.settings.remindOn) scheduleReminder(true, S.settings.remindTime);
  window.addEventListener('hashchange', route);
  if (!location.hash) history.replaceState(null, '', '#/home');
  route();
  registerSW();
  // Cloud sync (Firebase) — loads only when configured
  import('./sync.js').then((m) => m.initSync()).catch((e) => console.warn('sync', e));
  // When another device changes data, refresh list-type screens (never interrupt a review/quiz/form)
  let refreshTimer = null;
  window.addEventListener('sotu:data', () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      const r = parseHash();
      const safe = ['home', 'words', 'readingList', 'sync'].includes(r.name) || (r.name === 'lessons' && !r.params.idx) || (r.name === 'toeic' && !r.params.sub) || (r.name === 'grammar' && !r.params.sub);
      if (safe && !hasOpenSheet() && !document.activeElement?.matches?.('input,textarea,select')) route();
    }, 500);
  });
}

boot();
