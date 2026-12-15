// DATA-001, DATA-008, TEST-002 (script part)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ContentError } from '../../src/core/errors.ts';
import { missingWords, curriculumIssues } from '../../src/core/curriculum.ts';
import { contentRepository } from '../../src/data/content/repository.ts';
import { pinyinMatchesHanzi, validateContent } from '../../src/data/content/validate.ts';
import { strokeRepository } from '../../src/data/strokes/repository.ts';
import { checkCharacter } from '../../src/core/writing.ts';

const read = (f: string) => JSON.parse(readFileSync(`content/${f}`, 'utf8'));
const content = read('hsk1.json');
const official = read('official-hsk1-level1.json');

test('DATA-001: the content file passes the schema and the official-list check with 0 errors', () => {
  const r = validateContent(content, official);
  assert.deepEqual(r.errors, []);
  assert.equal(r.words, 300);
  assert.equal(r.sentences, 45);
  assert.ok(r.dialogueLines >= 45);
});

test('CORE-001 / DEC-056: 15 lessons, 20 words each, every word is in the official level-1 list, no word twice', () => {
  const lessons = content.lessons;
  assert.deepEqual(curriculumIssues(lessons, 15), []);
  assert.ok(lessons.every((l: any) => l.words.length === 20));
  const taught = new Set(lessons.flatMap((l: any) => l.words.map((w: any) => w.hanzi)));
  assert.equal(taught.size, 300);
  const outside = official.words.filter((w: any) => w.simplified.split('|').some((s: string) => taught.has(s))).length;
  assert.ok(outside >= 295, `only ${outside} chosen words map to official rows`);
  // The script can still report what was left out (CORE-001 helper).
  const left = missingWords(official.words.map((w: any) => w.simplified.split('|')[0]), lessons);
  assert.ok(left.length > 150 && left.length < 210);
});

test('every piece of content is marked unreviewed (UI-004, DEC-035)', () => {
  const flags: boolean[] = content.lessons.flatMap((l: any) => [
    ...l.words.map((w: any) => w.reviewed), ...l.sentences.map((s: any) => s.reviewed),
    ...l.dialogues.flatMap((d: any) => d.lines.map((x: any) => x.reviewed)),
  ]);
  assert.ok(flags.length > 400);
  assert.ok(flags.every((f) => f === false));
});

test('the validator catches broken content', () => {
  const broken = structuredClone(content);
  broken.lessons[0].words[0].thai = '';
  broken.lessons[0].words[1].pinyin = 'èr èr';
  broken.lessons[1].words[0].hanzi = '猫';
  delete broken.lessons[2].dialogues;
  broken.lessons.pop();
  const errors = validateContent(broken, official).errors.join('\n');
  assert.match(errors, /thai is empty/);
  assert.match(errors, /does not match/);
  assert.match(errors, /not in the official level-1 list/);
  assert.match(errors, /no dialogue/);
  assert.match(errors, /expected 15 lessons, got 14/);
  assert.deepEqual(validateContent(null).errors, ['content is not an object']);
});

test('pinyin check allows erhua and rejects tone numbers', () => {
  assert.equal(pinyinMatchesHanzi('哪儿', 'nǎr'), true);
  assert.equal(pinyinMatchesHanzi('儿子', 'érzi'), true);
  assert.equal(pinyinMatchesHanzi('我们', 'wǒ'), false);
  const bad = structuredClone(content);
  bad.lessons[0].words[0].pinyin = 'yi1';
  assert.match(validateContent(bad).errors.join(), /tone marks/);
});

test('DATA-001: the repository returns lessons, undefined for unknown ids, and refuses a corrupt file', async () => {
  const repo = contentRepository(content, official);
  assert.equal((await repo.lesson('L03'))?.words[0].hanzi, '爸爸');
  assert.equal(await repo.lesson('L99'), undefined);
  assert.equal(repo.contentVersion, '0.1.0');
  const bad = structuredClone(content); bad.lessons[0].words[0].thai = '';
  assert.throws(() => contentRepository(bad), (e: unknown) => e instanceof ContentError && e.code === 'corrupt');
});

test('DATA-008: stroke data exists for every character used and drawing the template strokes passes CORE-007', async () => {
  const texts: string[] = content.lessons.flatMap((l: any) => [
    ...l.words.map((w: any) => w.hanzi), ...l.sentences.map((s: any) => s.hanzi), ...l.dialogues.flatMap((d: any) => d.lines.map((x: any) => x.hanzi)),
  ]);
  const chars = [...new Set([...texts.join('')].filter((c) => /\p{Script=Han}/u.test(c)))];
  const repo = strokeRepository(async (f) => { try { return readFileSync(`content/strokes/${f}`, 'utf8'); } catch { return undefined; } });
  for (const c of chars) {
    const s = await repo.strokes(c);
    assert.ok(s.strokes.length >= 1 && s.medians.every((m) => m.length >= 2), c);
  }
  // Replaying a character's own medians as the learner's strokes passes; swapping the first two does not (when they differ enough).
  const ni = await repo.strokes('你');
  assert.deepEqual(checkCharacter(ni.medians, ni.medians), { passed: true });
  assert.equal(checkCharacter(ni.medians, [ni.medians[1], ni.medians[0], ...ni.medians.slice(2)]).passed, false);
  await assert.rejects(repo.strokes('猫'), (e: unknown) => e instanceof ContentError && e.code === 'not-found');
  assert.ok(readdirSync('content/strokes').includes('ARPHICPL.TXT'), 'license text must ship with the data');
});
