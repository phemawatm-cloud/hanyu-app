import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';

function files(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n), root) : [join(dir, n).slice(root.length + 1)]));
}

// Build step: copy /content next to the app (DATA-009) and write the service worker with the list of files to keep offline.
// The speech model (about 44 MB) is not in that list: it is fetched once when the learner first uses speaking, then kept (UI-DLG-5).
function offlinePlugin() {
  return {
    name: 'offline-files', apply: 'build' as const,
    closeBundle() {
      cpSync('content', 'dist/content', { recursive: true });
      const manifest = JSON.parse(readFileSync('content/offline-manifest.json', 'utf8')) as { files: { path: string; sha256: string }[] };
      const app = files('dist').filter((f) => !f.startsWith('content/') && f !== 'sw.js');
      const list = [...new Set(['./', ...app, ...manifest.files.map((f) => f.path)])];
      const hash = createHash('sha256');
      for (const f of app) hash.update(f).update(readFileSync(join('dist', f)));
      for (const f of manifest.files) hash.update(f.path + f.sha256);
      const version = hash.digest('hex').slice(0, 12);
      writeFileSync('dist/sw.js', readFileSync('src/app/sw.js', 'utf8').replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(list)));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [svelte(), offlinePlugin()],
  publicDir: 'public',
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
});
