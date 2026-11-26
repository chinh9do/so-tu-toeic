// Service worker: offline app shell + font cache. Bump VERSION on every deploy.
const VERSION = 'sotu-v1.0.0';
const SHELL = [
  'css/app.css',
  'data/lesson-exercises.json',
  'data/my-vocabulary.json',
  'data/readings-pack-1.json',
  'data/toeic-reading.json',
  'data/vocab-pack-2.json',
  'icons/apple-touch-icon.png',
  'icons/favicon-48.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'index.html',
  'js/ai.js',
  'js/data/grammar.js',
  'js/data/readings.js',
  'js/db.js',
  'js/dict.js',
  'js/excel.js',
  'js/firebase-config.js',
  'js/main.js',
  'js/native.js',
  'js/seed.js',
  'js/srs.js',
  'js/store.js',
  'js/sync.js',
  'js/tts.js',
  'js/ui.js',
  'js/views/common.js',
  'js/views/detail.js',
  'js/views/edit.js',
  'js/views/grammar.js',
  'js/views/home.js',
  'js/views/import.js',
  'js/views/lessons.js',
  'js/views/practice.js',
  'js/views/reading.js',
  'js/views/review.js',
  'js/views/settings.js',
  'js/views/sync.js',
  'js/views/toeic.js',
  'js/views/words.js',
  'manifest.webmanifest',
  'vendor/capacitor.js',
  'vendor/exceljs.min.js',
  'vendor/firebase.js',
  'vendor/ts-fsrs.umd.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(['./', ...SHELL.map((f) => './' + f)])));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION && k !== 'sotu-fonts').map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Google Fonts: stale-while-revalidate
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const cache = await caches.open('sotu-fonts');
      const hit = await cache.match(req);
      const net = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return; // APIs (dictionary, AI) go straight to the network
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (req.mode === 'navigate') {
      // app shell: cached index first so the app opens offline instantly
      return (await cache.match('./index.html')) || (await cache.match('./')) || fetch(req);
    }
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && !url.search) cache.put(req, res.clone()); // only plain static files are cached
      return res;
    } catch (err) {
      return new Response('Offline', { status: 503, statusText: 'Offline' });
    }
  })());
});
