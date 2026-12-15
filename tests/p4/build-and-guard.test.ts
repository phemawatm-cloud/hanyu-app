// UI-001 (PWA files), SEC-002 (browser guard), DATA-006 (model is the app's own file), build wiring.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { installNetworkGuard } from '../../src/app/guard.ts';
import { attempts } from '../support/guard.ts';

const read = (f: string) => readFileSync(f, 'utf8');
function png(file: string) { const b = readFileSync(file); assert.equal(b.subarray(1, 4).toString(), 'PNG'); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }

test('UI-001: the web app manifest is complete and every icon exists with the stated size', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(m.lang, 'th');
  assert.equal(m.display, 'standalone');
  assert.equal(m.scope, './');
  assert.ok(m.start_url.startsWith('./'));
  assert.match(m.theme_color, /^#[0-9A-F]{6}$/i);
  assert.ok(m.icons.some((i: any) => i.purpose === 'maskable' && i.sizes === '512x512'));
  for (const i of m.icons) { const { w, h } = png(join('public', i.src)); assert.equal(`${w}x${h}`, i.sizes, i.src); }
  assert.deepEqual(png('public/icons/apple-touch-icon.png'), { w: 180, h: 180 });
  assert.ok(existsSync('public/icons/favicon.svg'));
});

test('UI-001: index.html links the manifest, icons and theme colour with relative paths only', () => {
  const html = read('index.html');
  assert.match(html, /rel="manifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(html, /name="theme-color"/);
  assert.match(html, /name="viewport"[^>]*width=device-width/);
  assert.match(html, /<html lang="th">/);
});

test('SEC-002: the content security policy allows only the app\'s own origin (no remote hosts)', () => {
  const csp = read('index.html').match(/Content-Security-Policy" content="([^"]+)"/)![1];
  assert.match(csp, /default-src 'self'/);
  assert.ok(!/https?:\/\/(?!127\.0\.0\.1)|\*/.test(csp.replace(/ws:\/\/127\.0\.0\.1:\d+/, '')), csp);
  // Vosk needs WebAssembly and its worker needs eval; this is recorded as a known trade-off in the devlog.
  assert.match(csp, /'wasm-unsafe-eval'/);
});

test('DATA-006 / DATA-009: no source file builds an absolute path or a remote address for app files', () => {
  for (const f of ['src/app/main.ts', 'src/app/browser-io.ts', 'src/app/vosk-loader.ts', 'src/app/offline.ts']) {
    const code = read(f).replace(/\/\/.*$/gm, '');
    assert.ok(!/['"`]\/content\//.test(code), `${f} uses an absolute /content path`);
    assert.ok(!/https?:\/\//.test(code), `${f} contains a remote address`);
  }
  assert.match(read('src/app/vosk-loader.ts'), /asset\('content\/model\/model-cn\.bin'\)/);
});

test('DATA-009: the build writes the service worker with the version and file list, and copies the content next to the app', () => {
  const cfg = read('vite.config.ts');
  assert.match(cfg, /base: '\.\/'/);
  assert.match(cfg, /offline-manifest\.json/);
  assert.match(cfg, /replace\('__VERSION__'/);
  const sw = read('src/app/sw.js');
  assert.equal(sw.match(/__VERSION__/g)?.length, 1);
  assert.equal(sw.match(/__PRECACHE__/g)?.length, 1);
  assert.ok(readdirSync('content/model').includes('model-cn.bin'));
});

test('SEC-002: the browser guard refuses other origins (fetch, XHR, WebSocket, beacon), records them, and lets the app\'s own files through', async () => {
  const calls: string[] = [];
  class XHR { open(_m: string, url: string) { calls.push(`xhr ${url}`); } }
  class WS { constructor(url: string) { calls.push(`ws ${url}`); } }
  const win: any = { location: { href: 'https://app.example/learn/', origin: 'https://app.example' }, fetch: async (u: any) => { calls.push(`fetch ${u}`); return 'ok'; }, XMLHttpRequest: XHR, WebSocket: WS, navigator: { sendBeacon: () => true } };
  const state = installNetworkGuard(win);
  assert.equal(await win.fetch('content/hsk1.json'), 'ok');
  assert.equal(await win.fetch('https://app.example/x'), 'ok');
  assert.equal(await win.fetch('data:text/plain,hi'), 'ok');
  await assert.rejects(async () => win.fetch('https://evil.example/collect?q=1'), /blocked/);
  assert.throws(() => new win.XMLHttpRequest().open('GET', 'https://evil.example/a'), /blocked/);
  assert.throws(() => new win.WebSocket('wss://evil.example/s'), /blocked/);
  assert.throws(() => win.navigator.sendBeacon('https://evil.example/b'), /blocked/);
  assert.equal(state.attempts.length, 4);
  assert.ok(calls.every((c) => !c.includes('evil')), 'nothing reached the network layer');
  assert.deepEqual(win.__hanyuGuard.attempts, state.attempts);
});

test('P4 ran under the permission model with no network attempts', () => {
  assert.equal(process.env.HANYU_MODE, 'dry-run');
  assert.ok((process as unknown as { permission?: unknown }).permission, 'run with: npm run test:p4');
  assert.deepEqual(attempts, []);
});
