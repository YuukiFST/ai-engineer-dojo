// Each version of the app is stored whole in its own cache and served only from there, so a slow
// network can never mix files of two versions. A new version installs in the background and
// takes over once the open page has finished loading (see app.js); the next launch shows it.
// `npm run offline` rewrites the two constants below; `npm run check` fails when they are stale.
const VERSION = '0056705eab8d';
const APP_FILES = [
  './',
  'css/study.css',
  'css/styles.css',
  'fonts/nunito-italic.woff2',
  'fonts/nunito.woff2',
  'icons/favicon-48.png',
  'icons/icon-192.png',
  'icons/mascot.webp',
  'js/app.js',
  'js/backup.js',
  'js/lessons.js',
  'js/offline.js',
  'js/questions/classificadores.js',
  'js/questions/contexto.js',
  'js/questions/custo-cache.js',
  'js/questions/evals.js',
  'js/questions/fine-tuning.js',
  'js/questions/fundamentos.js',
  'js/questions/harness.js',
  'js/questions/index.js',
  'js/questions/inferencia.js',
  'js/questions/memoria.js',
  'js/questions/multi-agentes.js',
  'js/questions/producao.js',
  'js/questions/prompt-engineering.js',
  'js/questions/rag.js',
  'js/questions/system-design.js',
  'js/questions/tool-calling.js',
  'js/questions/transformers.js',
  'js/rich-text.js',
  'js/router.js',
  'js/sound.js',
  'js/srs.js',
  'js/storage.js',
  'js/views/diagram-vertical.js',
  'js/views/diagram.js',
  'js/views/dialog.js',
  'js/views/lesson.js',
  'js/views/library-filter.js',
  'js/views/path.js',
  'js/views/screens.js',
  'js/views/study.js',
  'js/views/toast.js',
  'js/views/ui.js',
  'manifest.webmanifest',
];

const CACHE_PREFIX = 'ai-engineer-dojo';
const CACHE_NAME = `${CACHE_PREFIX}-${VERSION}`;

async function storeApp() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(APP_FILES.map((path) => new Request(path, { cache: 'reload' })));
}

// The cache storage is shared with every other site on the same origin (yuukifst.github.io).
async function dropOldVersions() {
  const names = await caches.keys();
  const old = names.filter((name) => name !== CACHE_NAME && (name === CACHE_PREFIX || name.startsWith(`${CACHE_PREFIX}-`)));
  await Promise.all(old.map((name) => caches.delete(name)));
}

async function fromThisVersion(request) {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(request, { ignoreSearch: request.mode === 'navigate' })) ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(storeApp()));
self.addEventListener('activate', (event) => event.waitUntil(dropOldVersions().then(() => self.clients.claim())));
self.addEventListener('message', (event) => {
  if (event.data === 'take-over') self.skipWaiting();
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fromThisVersion(request));
});
