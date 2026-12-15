// TEST-002 script: validates content/hsk1.json against the schema and the official level-1 list.
// Exit code 1 when there are errors. Warnings (characters not yet taught) are for the human reviewer.
import { readFileSync } from 'node:fs';
import { validateContent } from '../src/data/content/validate.ts';

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}`, import.meta.url), 'utf8'));
const content = read('hsk1.json');
const official = read('official-hsk1-level1.json');
const r = validateContent(content, official);
const chosen = new Set(content.lessons.flatMap((l) => l.words.map((w) => w.hanzi)));
const notChosen = official.words.filter((w) => !w.simplified.split('|').some((s) => chosen.has(s)));
console.log(`words ${r.words}, sentences ${r.sentences}, dialogue lines ${r.dialogueLines}; official level-1 words not chosen: ${notChosen.length} of ${official.words.length}`);
for (const e of r.errors) console.error('ERROR  ', e);
for (const w of r.warnings) console.warn('WARNING', w);
console.log(`${r.errors.length} errors, ${r.warnings.length} warnings`);
process.exit(r.errors.length ? 1 : 0);
