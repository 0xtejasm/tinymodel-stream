// tinymodel.stream service worker.
// Navigations stay fresh (network first, cache fallback when offline).
// Same-origin assets, the R2 runtime and model weights are cached after
// first use (status-200, non-Range responses only).
const CACHE = 'tinymodel-v3';
// Hashed entry assets are injected by scripts/postbuild.mjs.
const BUILD_ASSETS = [];
const SHELL = [
  '/',
  '/manifest.webmanifest',
  '/tinymodels-logo.svg',
  '/icon-192.png',
  '/fonts/ibm-plex-sans-400.woff2',
  '/fonts/ibm-plex-sans-700.woff2',
  '/fonts/ibm-plex-mono-500.woff2',
  ...BUILD_ASSETS,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

async function cacheFirst(request) {
  // Range probes and partial responses must never be cached.
  if (request.headers.has('range')) return fetch(request);
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (
    response.ok &&
    response.status === 200 &&
    (response.type === 'basic' || response.type === 'cors')
  ) {
    const cache = await caches.open(CACHE);
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => (await caches.match(request)) ?? (await caches.match('/'))),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Runtime WASM (R2) and model weights (Hugging Face): cache status-200
  // responses only; Range probes and partial responses are never cached.
  if (url.hostname === 'assets.tinymodel.stream' || url.hostname.endsWith('huggingface.co')) {
    event.respondWith(cacheFirst(request));
  }
});
