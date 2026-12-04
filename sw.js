/* ============================================================
   FLOWRA — service worker
   Offline-first shell. Health records never leave the device.
   ============================================================ */
// Cache key, not the app version: date-stamp it whenever the shipped files change so
// every client picks up the new build. (Deliberately decoupled from package.json.)
const VERSION = 'flowra-2026-12-01.15';
const CORE = [
  './',
  './index.html',
  './css/tokens.css',
  './css/editorial.css',
  './css/ui.css',
  './js/cycle.js',
  './js/store.js',
  './js/food.js',
  './js/ui.js',
  './js/guide.js',
  './js/buddy.js',
  './js/main.js',
  './manifest.webmanifest',
  './fonts/inter-latin-var.woff2',
  './fonts/fraunces-latin-var.woff2',
  './fonts/fraunces-latin-var-italic.woff2',
  './icons/icon.svg',
  './img/start.jpg',
  './img/login-hero-2.jpg',
  './img/login-hero-3.jpg',
  './img/onboard-rhythm.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

/* Inside the installed Android/iOS app the web files are bundled with the APK/IPA,
   so a cache can only ever serve an older build than the one the person installed —
   that is how a fix "does not arrive" on a phone. In the native shell this worker
   therefore deletes every cache, unregisters itself and reloads the app once. */
const NATIVE_SHELL = (() => {
  try {
    const origin = String(self.location.origin || '');
    return origin === 'https://localhost' || origin === 'http://localhost' || origin.indexOf('capacitor:') === 0;
  } catch (e) {
    return false;
  }
})();

self.addEventListener('install', (event) => {
  if (NATIVE_SHELL) { self.skipWaiting(); return; }
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  if (NATIVE_SHELL) {
    event.waitUntil((async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
        await self.registration.unregister();
        const clients = await self.clients.matchAll({ type: 'window' });
        clients.forEach((c) => { try { c.navigate(c.url); } catch (e) { /* ignore */ } });
      } catch (e) { /* nothing else to do */ }
    })());
    return;
  }
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (NATIVE_SHELL) return;   // hand every request straight to the bundled files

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
