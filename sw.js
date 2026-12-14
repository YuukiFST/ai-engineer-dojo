// Network-first for same-origin GETs: online users get the latest questions, and the
// cached copy keeps the app working offline. A slow network falls back to the cache after
// NETWORK_TIMEOUT_MS, so a weak connection never holds the launch. Google Fonts are
// cache-first, so the installed app keeps its font offline.
const CACHE_NAME = 'ai-engineer-dojo';
const NETWORK_TIMEOUT_MS = 2500;
const FONT_ORIGINS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

function putInCache(request, response) {
  const copy = response.clone();
  caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
  return response;
}

async function networkFirst(request) {
  const network = fetch(request).then((response) => putInCache(request, response));
  const cached = await caches.match(request);
  if (!cached) return network;
  const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_TIMEOUT_MS));
  return Promise.race([network.catch(() => cached), timeout]);
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  return cached ?? fetch(request).then((response) => putInCache(request, response));
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const { origin } = new URL(request.url);
  if (FONT_ORIGINS.includes(origin)) event.respondWith(cacheFirst(request));
  else if (origin === self.location.origin) event.respondWith(networkFirst(request).catch(() => Response.error()));
});
