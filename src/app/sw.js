// Service worker (DATA-009): the app works offline after the first visit. Written by hand; no library.
// The build (vite.config.ts) fills in the version and the file list below. New versions wait until the learner agrees (UI-DLG-6).
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const APP_CACHE = 'hanyu-app-' + VERSION;
const MODEL_CACHE = 'hanyu-model-v1'; // kept across versions: the speech model is large and rarely changes
const scope = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(PRECACHE.map(scope))));
});
self.addEventListener('message', (event) => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('hanyu-app-') && key !== APP_CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

// Safari asks for audio in byte ranges and wants a 206 answer; build it from the cached full file.
async function ranged(request, response) {
  const range = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '');
  if (!range) return response;
  const blob = await response.blob();
  const start = range[1] === '' ? Math.max(0, blob.size - Number(range[2])) : Number(range[1]);
  const end = range[1] !== '' && range[2] !== '' ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1;
  return new Response(blob.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream', 'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${blob.size}` } });
}

async function answer(request) {
  const url = new URL(request.url);
  const isModel = url.href.startsWith(scope('content/model/'));
  let hit = await (await caches.open(isModel ? MODEL_CACHE : APP_CACHE)).match(request.url);
  if (!hit && !isModel) hit = await caches.match(request.url);
  if (hit) return ranged(request, hit);
  if (request.mode === 'navigate') { const shell = await caches.match(scope('index.html')); if (shell) return shell; }
  const response = await fetch(request);
  if (isModel && response.ok && !request.headers.has('range')) await (await caches.open(MODEL_CACHE)).put(request.url, response.clone());
  return response;
}
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) { event.respondWith(Response.error()); return; } // SEC-002: nothing leaves the app's own origin
  event.respondWith(answer(request));
});
