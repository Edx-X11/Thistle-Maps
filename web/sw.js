/* Lets Thistle Maps open without a connection: keeps the app itself, and the letters and symbols the map has used. Map areas are kept by the app. (MIT) */
const VERSION = '86393d2eefbf';
const FILES = ["./","app.css","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-mask.png","icons/icon.svg","js/aerial.js","js/app.js","js/book.js","js/codes.js","js/db.js","js/eyes.js","js/fares.js","js/files.js","js/hours.js","js/kinds.js","js/lens.js","js/native.js","js/old.js","js/photos.js","js/reviews.js","js/services.js","js/style.js","js/transit.js","js/weather.js","lenses/list.js","manifest.webmanifest","rbis/interp.js","rbis/parser.js","vendor/maplibre-gl-shared.mjs","vendor/maplibre-gl-worker.mjs","vendor/maplibre-gl.css","vendor/maplibre-gl.mjs"];
const APP = 'app-' + VERSION, BITS = 'bits';
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('app-') && x !== APP).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) { if (!u.href.startsWith(self.registration.scope)) return; e.respondWith(caches.open(APP).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); return; }
  // fonts and symbols hardly ever change; everything else (searches, directions, map pieces) is left alone
  if (/\/(fonts|sprites)\//.test(u.pathname)) e.respondWith(caches.open(BITS).then(async c => { const k = await c.match(e.request.url); if (k) return k; const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()); return r; }));
});
