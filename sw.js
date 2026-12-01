/* ============================================================
   FLOWRA — service worker
   Offline-first shell. Health records never leave the device.
   ============================================================ */
// Cache key, not the app version: date-stamp it whenever the shipped files change so
// every client picks up the new build. (Deliberately decoupled from package.json.)
const VERSION = 'flowra-2026-12-01.2';
const CORE = [
  './',
  './index.html',
  './css/tokens.css',
  './css/editorial.css',
  './css/ui.css',
  './js/cycle.js',
  './js/store.js',
  './js/ui.js',
  './js/main.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // never cache anything that looks like an API call
  if (!sameOrigin) {
    // fonts and other static assets: stale-while-revalidate
    event.respondWith(
      caches.open(VERSION + '-ext').then((cache) =>
        cache.match(req).then((hit) => {
          const fetchPromise = fetch(req).then((res) => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          }).catch(() => hit);
          return hit || fetchPromise;
        })
      )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) {
        // refresh in background
        fetch(req).then((res) => {
          if (res && res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
        }).catch(() => {});
        return hit;
      }
      return fetch(req).then((res) => {
        if (res && res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
