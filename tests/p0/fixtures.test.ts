// Fixtures are synthetic and well formed; fakes keep dry-run and real progress apart.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Lesson, Progress } from '../../src/core/ports.ts';
import { fakeContent, fakeProgress } from '../../src/data/fake/index.ts';

const read = (name: string) => JSON.parse(readFileSync(`fixtures/${name}`, 'utf8'));
const lessons: Lesson[] = read('lessons.json').lessons;

test('lesson fixture has 10 unique, complete, unreviewed words', () => {
  const words = lessons.flatMap((l) => l.words);
  assert.equal(words.length, 10);
  assert.equal(new Set(words.map((w) => w.id)).size, 10);
  for (const w of words) {
    assert.ok(w.hanzi && w.pinyin && w.thai, w.id);
    assert.equal(w.reviewed, false);
  }
});

test('audio fixtures are WAV files', () => {
  for (const name of ['silence.wav', 'tone.wav']) {
    assert.equal(readFileSync(`fixtures/${name}`).subarray(0, 4).toString('ascii'), 'RIFF');
  }
});

test('fake content returns lessons and undefined for unknown ids', async () => {
  const content = fakeContent(lessons);
  assert.equal((await content.lesson('fx-01'))?.words.length, 5);
  assert.equal(await content.lesson('missing'), undefined);
});

test('writing dry-run progress leaves real progress unchanged', async () => {
  const repo = fakeProgress();
  const synthetic: Progress = read('progress.dry-run.json').progress;
  await repo.save('dry-run', synthetic);
  assert.deepEqual(await repo.load('dry-run'), synthetic);
  assert.deepEqual((await repo.load('real')).completedLessons, []);
});
