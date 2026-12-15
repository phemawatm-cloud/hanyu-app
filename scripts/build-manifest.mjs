// DATA-009: lists every file the app needs offline (content, audio, stroke data) with size and sha256, so the P4 service worker can precache them.
// The speech model (large) is listed apart under "modelFiles": the app fetches it once, on the first use of speaking, and keeps it (UI-DLG-5).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const dirs = ['content/audio', 'content/strokes'];
const files = ['content/hsk1.json', 'content/official-hsk1-level1.json', 'content/LICENSE-hsk30.txt'];
const entries = [];
const add = (rel) => { const b = readFileSync(join(root, rel)); entries.push({ path: rel, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }); };
files.forEach(add);
for (const d of dirs) for (const f of readdirSync(join(root, d)).sort()) if (statSync(join(root, d, f)).isFile() && f !== 'audio-manifest.json') add(`${d}/${f}`);
add('content/audio/audio-manifest.json');
const modelFiles = ['content/model/vosk.js', 'content/model/model-cn.bin', 'content/model/LICENSE-vosk.txt'].map((rel) => { const b = readFileSync(join(root, rel)); return { path: rel, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; });
const total = entries.reduce((n, e) => n + e.bytes, 0);
writeFileSync(join(root, 'content/offline-manifest.json'), JSON.stringify({
  manifestVersion: 1, contentVersion: JSON.parse(readFileSync(join(root, 'content/hsk1.json'), 'utf8')).contentVersion, totalBytes: total, files: entries,
  modelFiles,
}, null, 1));
console.log(JSON.stringify({ files: entries.length, totalBytes: total, modelBytes: modelFiles.reduce((n, f) => n + f.bytes, 0) }));
