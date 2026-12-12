// V11-B uses a network-first document and cache-first, same-origin assets.
const SCOPE = new URL(self.registration.scope).pathname;
const CACHE_NAME = 'hyatt-v11b-cache-v20261213u4-'+SCOPE;
const shellURL = new URL('./index.html', self.location.href).href;

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('hyatt-v11b-cache-') && name.endsWith('-'+SCOPE) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

const isAsset = url => /\.(glb|bin|webp|png|wasm|m?js|json|css)$/i.test(url.pathname);

// Prime only resources already used by the first uncontrolled page. The HTTP
// cache can supply their bodies without starting another cold transfer.
self.addEventListener('message', event => {
  if (event.data?.type !== 'prime-first-visit' || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const urls = new Set(event.data.urls);
    const pathURL = new URL(event.source?.url || shellURL);
    if (pathURL.origin === location.origin && [SCOPE, new URL(shellURL).pathname].includes(pathURL.pathname)) {
      const page = await fetch(pathURL.href, {cache:'force-cache'}).catch(()=>null);
      if (page?.ok && (await page.clone().text()).includes('viewer_fast_CX.js?v=v11b-20261213u4')) await cache.put(shellURL,page);
    }
    await Promise.allSettled([...urls].map(async value => {
      const url = new URL(value);
      if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
      if (url.href !== shellURL && !isAsset(url)) return;
      if (await cache.match(url.href)) return;
      const response = await fetch(url.href, { cache: 'force-cache' });
      if (response.ok) await cache.put(url.href, response);
    }));
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('Range')) return;
  const navigation = req.mode === 'navigate';
  const scope = new URL(self.registration.scope);
  if (navigation && url.pathname !== scope.pathname && url.pathname !== new URL(shellURL).pathname) return;
  if (!navigation && (!url.href.startsWith(scope.href) || !isAsset(url))) return;

  const cache = caches.open(CACHE_NAME);
  const key = navigation ? shellURL : req;
  const hit = cache.then(store => store.match(key)).catch(() => undefined);
  // Register the write lifetime synchronously, even for a response that
  // finishes after a navigation timeout and cached fallback.
  const request = (async () => {
    if (!navigation && req.cache !== 'reload') {
      const cached = await hit;
      if (cached) return { response: cached };
    }
    const response = await fetch(req);
    return { response, copy: response.ok ? response.clone() : null };
  })();
  event.waitUntil(request.then(async ({copy}) => {
    if (copy) await (await cache).put(key, copy);
  }).catch(() => {}));

  const network = request.then(({response}) => response);
  if (!navigation) {
    event.respondWith(network);
    return;
  }
  event.respondWith((async () => {
    let timer;
    try {
      const timeout = new Promise(resolve => { timer = setTimeout(resolve, 2500); });
      const first = await Promise.race([network, timeout]);
      if (first?.ok) return first;
      return (await hit) || first || (await network);
    } catch (error) {
      const cached = await hit;
      if (cached) return cached;
      throw error;
    } finally {
      clearTimeout(timer);
    }
  })());
});
