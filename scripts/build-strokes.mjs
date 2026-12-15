// Copies stroke data for every character used in content/hsk1.json (words, sentences, dialogues) into content/strokes/,
// together with the Arphic Public License text. Source: the hanzi-writer-data package installed in .p0-eval/hanzi.
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const src = join(root, '.p0-eval/hanzi/node_modules/hanzi-writer-data');
const dst = join(root, 'content/strokes');
const content = JSON.parse(readFileSync(join(root, 'content/hsk1.json'), 'utf8'));
const texts = content.lessons.flatMap((l) => [
  ...l.words.map((w) => w.hanzi), ...(l.sentences ?? []).map((s) => s.hanzi), ...(l.dialogues ?? []).flatMap((d) => d.lines.map((x) => x.hanzi)),
]);
const chars = [...new Set([...texts.join('')].filter((c) => /\p{Script=Han}/u.test(c)))].sort();
mkdirSync(dst, { recursive: true });
const missing = [];
for (const c of chars) existsSync(join(src, `${c}.json`)) ? copyFileSync(join(src, `${c}.json`), join(dst, `${c}.json`)) : missing.push(c);
copyFileSync(join(src, 'ARPHICPL.TXT'), join(dst, 'ARPHICPL.TXT'));
console.log(JSON.stringify({ characters: chars.length, copied: chars.length - missing.length, missing }));
