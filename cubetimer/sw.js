// Keeps the timer working offline. Change VERSION whenever any file changes.
const VERSION = 'cubetimer-1';
const FILES = [
  './', 'style.css', 'app.js', 'core.js', 'oll-algs.js', 'background.js', 'manifest.json',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

const store = (cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(store));
});

// Other apps on this site have caches too, so only remove old ones of ours.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cubetimer-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const opening = e.request.mode === 'navigate', wanted = opening ? './' : e.request;
  // Another app on this site can clear every cache, so put ours back when it's short.
  if (opening) {
    e.waitUntil(caches.open(VERSION).then(async (cache) => {
      if ((await cache.keys()).length < FILES.length) await store(cache);
    }).catch(() => {})); // offline: next time
  }
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    return (await cache.match(wanted)) ?? fetch(e.request);
  }));
});
