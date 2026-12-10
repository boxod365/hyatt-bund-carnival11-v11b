// Service Worker for V11-B Hyatt Bund Carnival 3D Exhibition
// Strategy:
//  - HTML navigation: Network-First (2.5s timeout -> Cache fallback) so updates deploy immediately
//  - Immutable 3D assets (.glb, .webp, .png, .wasm, .js, .json): Cache-First for instant <0.6s repeat opens & offline resilience
const CACHE_NAME = 'hyatt-v11b-cache-v20261210e';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('hyatt-v11b-cache-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

function isCacheableAsset(url) {
  return /\.(glb|webp|png|wasm|js|mjs|json|css)(\?.*)?$/i.test(url.pathname + url.search);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. HTML document: Network-First with timeout fallback to cache
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    event.respondWith(
      Promise.race([
        fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('net-timeout')), 2500)),
      ]).catch(() => caches.match(req).then((hit) => hit || fetch(req)))
    );
    return;
  }

  // 2. 3D GLB, textures, Draco WASM, vendor scripts: Cache-First
  if (isCacheableAsset(url)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
  }
});
