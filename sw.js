const CACHE_NAME = 'ptit-parking-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './styles/tokens.css',
  './styles/components.css',
  './styles/views.css',
  './js/icons.js',
  './js/utils.js',
  './js/qr.js',
  './js/data.js',
  './js/store.js',
  './js/ai-server.js',
  './js/views/home.js',
  './js/views/qr-ticket.js',
  './js/views/tickets.js',
  './js/views/ai-parking.js',
  './js/views/face-gate.js',
  './js/views/profile.js',
  './js/views/activity.js',
  './js/app.js',
  './assets/icon-192.svg',
  './assets/icon-512.svg',
  './assets/ptit-crest.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => null)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch(() => caches.match('./index.html'));
    })
  );
});
