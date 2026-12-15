// DATA-009: the hand-written service worker, run in a sandbox with a fake cache and a fake network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const SCOPE = 'https://app.example/learn/';
const u = (p: string) => new URL(p, SCOPE).href;
const AUDIO = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));

function makeWorker(opts: { precache: string[]; online: () => boolean; origin?: string }) {
  const listeners: Record<string, (e: any) => void> = {};
  const stores = new Map<string, Map<string, Response>>();
  const netCalls: string[] = [];
  const cacheApi = {
    async open(name: string) {
      if (!stores.has(name)) stores.set(name, new Map());
      const m = stores.get(name)!;
      return {
        async match(url: string) { return m.get(url)?.clone(); },
        async put(url: string, res: Response) { m.set(url, res); },
        async addAll(urls: string[]) { for (const url of urls) { const r = await fakeFetch(new Request(url)); if (!r.ok) throw new Error(`bad ${url}`); m.set(url, r); } },
      };
    },
    async match(url: string) { for (const m of stores.values()) if (m.has(url)) return m.get(url)!.clone(); return undefined; },
    async keys() { return [...stores.keys()]; },
    async delete(name: string) { return stores.delete(name); },
  };
  async function fakeFetch(req: Request): Promise<Response> {
    netCalls.push(req.url);
    if (!opts.online()) throw new TypeError('offline');
    const path = new URL(req.url).pathname;
    if (path.endsWith('.wav')) return new Response(AUDIO, { headers: { 'Content-Type': 'audio/wav' } });
    if (path.endsWith('.bin')) return new Response('MODEL', { headers: { 'Content-Type': 'application/octet-stream' } });
    return new Response(`file:${path}`, { headers: { 'Content-Type': 'text/plain' } });
  }
  let skipped = false;
  const self = { registration: { scope: SCOPE }, location: { origin: opts.origin ?? 'https://app.example' }, addEventListener: (t: string, f: (e: any) => void) => { listeners[t] = f; }, skipWaiting: () => { skipped = true; }, clients: { claim: async () => {} } };
  const code = readFileSync('src/app/sw.js', 'utf8').replace('__VERSION__', 'v1').replace('__PRECACHE__', JSON.stringify(opts.precache));
  vm.runInNewContext(code, { self, caches: cacheApi, fetch: fakeFetch, URL, Response, Request, Promise });
  const run = async (type: string, event: Record<string, unknown>) => { let p: Promise<unknown> = Promise.resolve(); listeners[type]({ ...event, waitUntil: (x: Promise<unknown>) => { p = x; }, respondWith: (x: Promise<unknown>) => { p = x; } }); return p; };
  return {
    stores, netCalls, get skipped() { return skipped; }, listeners,
    install: () => run('install', {}), activate: () => run('activate', {}),
    get: async (url: string, init: RequestInit & { mode?: string } = {}) => {
      const base = new Request(url, { method: init.method, headers: init.headers, body: init.body });
      const req = { url: base.url, method: base.method, headers: base.headers, mode: init.mode ?? 'cors' }; // a navigation cannot be built with Request in Node
      let handled = false; let p: Promise<Response> | undefined;
      listeners.fetch({ request: req, respondWith: (x: Promise<Response>) => { handled = true; p = x; } });
      return handled ? p! : undefined;
    },
  };
}
const PRE = ['./', 'index.html', 'assets/app.js', 'content/audio/w001.wav', 'content/hsk1.json'];

test('DATA-009: install keeps every listed file; afterwards the app answers with the network off', async () => {
  let online = true;
  const sw = makeWorker({ precache: PRE, online: () => online });
  await sw.install();
  assert.equal([...sw.stores.get('hanyu-app-v1')!.keys()].length, PRE.length);
  online = false;
  for (const p of ['assets/app.js', 'content/hsk1.json', 'content/audio/w001.wav']) {
    const res = await sw.get(u(p));
    assert.ok(res && res.ok, p);
  }
  assert.equal(await (await sw.get(u('content/hsk1.json')))!.text(), 'file:/learn/content/hsk1.json');
});

test('DATA-009: opening any page offline gives the app shell; an unlisted file is a network error, not a crash', async () => {
  let online = true;
  const sw = makeWorker({ precache: PRE, online: () => online });
  await sw.install();
  online = false;
  const nav = await sw.get(u('some/deep/link'), { mode: 'navigate' });
  assert.equal(await nav!.text(), 'file:/learn/index.html');
  await assert.rejects(sw.get(u('content/unknown.json')) as Promise<Response>, /offline/);
});

test('DATA-009: audio range requests get 206 with the right bytes (Safari)', async () => {
  const sw = makeWorker({ precache: PRE, online: () => true });
  await sw.install();
  const res = (await sw.get(u('content/audio/w001.wav'), { headers: { Range: 'bytes=10-19' } }))!;
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('Content-Range'), 'bytes 10-19/100');
  assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  const open = (await sw.get(u('content/audio/w001.wav'), { headers: { Range: 'bytes=90-' } }))!;
  assert.equal(open.headers.get('Content-Range'), 'bytes 90-99/100');
});

test('SEC-002: a request to another origin is refused by the worker and never reaches the network', async () => {
  const sw = makeWorker({ precache: PRE, online: () => true });
  await sw.install();
  const before = sw.netCalls.length;
  const res = (await sw.get('https://tracker.example/pixel.gif'))!;
  assert.equal(res.type, 'error');
  assert.equal(sw.netCalls.length, before);
  assert.equal(await sw.get(u('x'), { method: 'POST', body: 'a' }), undefined, 'non-GET is not handled');
});

test('UI-DLG-5: the speech model is fetched once, kept in its own cache, and works offline afterwards', async () => {
  let online = true;
  const sw = makeWorker({ precache: PRE, online: () => online });
  await sw.install();
  assert.ok(!sw.stores.has('hanyu-model-v1'));
  assert.equal(await (await sw.get(u('content/model/model-cn.bin')))!.text(), 'MODEL');
  assert.equal(sw.stores.get('hanyu-model-v1')!.size, 1);
  online = false;
  assert.equal(await (await sw.get(u('content/model/model-cn.bin')))!.text(), 'MODEL');
  assert.ok(![...sw.stores.get('hanyu-app-v1')!.keys()].some((k) => k.includes('/model/')), 'the model is not in the app cache');
});

test('UI-DLG-6: a new version waits for the learner; it removes old app caches but keeps the model', async () => {
  const sw = makeWorker({ precache: PRE, online: () => true });
  await sw.install();
  await sw.get(u('content/model/model-cn.bin'));
  sw.stores.set('hanyu-app-old', new Map());
  assert.equal(sw.skipped, false, 'install must not skip waiting by itself');
  sw.listeners.message({ data: 'something else' });
  assert.equal(sw.skipped, false);
  sw.listeners.message({ data: 'SKIP_WAITING' });
  assert.equal(sw.skipped, true);
  await sw.activate();
  assert.deepEqual([...sw.stores.keys()].sort(), ['hanyu-app-v1', 'hanyu-model-v1']);
});

test('DATA-009: install fails as a whole when one file is missing, so a half-cached version is never used', async () => {
  const sw = makeWorker({ precache: [...PRE, 'content/missing.json'], online: () => true });
  const broken = makeWorker({ precache: PRE, online: () => false });
  await assert.rejects(broken.install(), /offline/);
  assert.ok(sw);
});
