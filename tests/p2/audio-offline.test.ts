// DATA-004 (reference audio) and DATA-009 (everything needed offline is listed and present)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkCharacter } from '../../src/core/writing.ts';
import { recordSkillResult, SKILLS, lessonStatuses } from '../../src/core/curriculum.ts';
import { listeningQuestions, scoreAnswers } from '../../src/core/listening.ts';
import { readingExercise, scoreReading } from '../../src/core/reading.ts';
import { attemptSpeaking } from '../../src/core/speaking.ts';
import { applyAnswer, dueQueue } from '../../src/core/review.ts';
import { fakeRecognizer } from '../../src/data/fake/index.ts';
import { contentRepository } from '../../src/data/content/repository.ts';
import { decodeWav } from '../../src/data/speech/vosk.ts';
import { memoryKv } from '../../src/data/storage/kv.ts';
import { progressRepository } from '../../src/data/storage/progress.ts';
import { strokeRepository } from '../../src/data/strokes/repository.ts';
import { attempts } from '../support/guard.ts';

const read = (f: string) => JSON.parse(readFileSync(`content/${f}`, 'utf8'));
const content = read('hsk1.json');
const audio = read('audio/audio-manifest.json');
const offline = read('offline-manifest.json');

const ids = (): string[] => content.lessons.flatMap((l: any) => [
  ...l.words.map((w: any) => w.id), ...l.sentences.map((s: any) => s.id),
  ...l.dialogues.flatMap((d: any) => d.lines.map((_: any, i: number) => `${d.id}-${i + 1}`)),
]);

test('DATA-004: every word, sentence and dialogue line has an audio file, made offline with the recorded model and voices', () => {
  const all = ids();
  assert.equal(all.length, 412);
  for (const id of all) assert.ok(audio.clips[id], `no audio for ${id}`);
  assert.equal(Object.keys(audio.clips).length, all.length);
  assert.equal(audio.networkAttempts, 0);
  assert.match(audio.model, /Kokoro-82M-v1\.1-zh \(Apache-2\.0\)/);
  assert.deepEqual(audio.voices, ['zf_001', 'zm_011']); // DEC-057
});

test('DATA-004: the files are real speech-length WAVs that match their recorded hashes', () => {
  for (const [id, c] of Object.entries<any>(audio.clips)) {
    const bytes = readFileSync(`content/audio/${c.file}`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), c.sha256, id);
    const w = decodeWav(new Uint8Array(bytes));
    assert.equal(w.sampleRate, 24000);
    const seconds = w.samples.length / w.sampleRate;
    assert.ok(seconds >= 0.3 && seconds < 15, `${id}: ${seconds}s`);
    assert.ok(w.samples.some((x) => Math.abs(x) > 0.01), `${id}: silent`);
  }
});

test('DATA-004: dialogue line audio uses the voice of its speaker', () => {
  for (const l of content.lessons) for (const d of l.dialogues) d.lines.forEach((ln: any, i: number) => {
    assert.equal(audio.clips[`${d.id}-${i + 1}`].voice, ln.speaker === 'A' ? 'zf_001' : 'zm_011');
  });
  assert.ok(content.lessons.every((l: any) => l.words.every((w: any) => audio.clips[w.id].voice === 'zf_001')));
});

test('DATA-009: the offline manifest lists every content, audio and stroke file with matching size and hash', () => {
  const listed = new Map<string, any>(offline.files.map((f: any) => [f.path, f]));
  for (const id of ids()) assert.ok(listed.has(`content/audio/${audio.clips[id].file}`), id);
  for (const f of ['content/hsk1.json', 'content/official-hsk1-level1.json', 'content/strokes/ARPHICPL.TXT', 'content/audio/audio-manifest.json']) assert.ok(listed.has(f), f);
  let total = 0;
  for (const [path, e] of listed) {
    const b = readFileSync(path);
    assert.equal(b.length, e.bytes, path);
    assert.equal(createHash('sha256').update(b).digest('hex'), e.sha256, path);
    total += e.bytes;
  }
  assert.equal(total, offline.totalBytes);
  assert.equal(offline.contentVersion, content.contentVersion);
  assert.equal(offline.modelFiles.length, 3, 'the speech model is listed apart from the precache list');
  for (const m of offline.modelFiles) {
    assert.equal(createHash('sha256').update(readFileSync(m.path)).digest('hex'), m.sha256, m.path);
    assert.ok(!listed.has(m.path));
  }
});

test('DATA-009: a full lesson on all four skills runs with only local files and no network attempts', async () => {
  const before = attempts.length;
  const repo = contentRepository(content, read('official-hsk1-level1.json'));
  const progress = progressRepository(memoryKv());
  const strokes = strokeRepository(async (f) => { try { return readFileSync(`content/strokes/${f}`, 'utf8'); } catch { return undefined; } });
  const lessons = await Promise.all(['L01', 'L02'].map((id) => repo.lesson(id)));
  const lesson = lessons[0]!;
  let p = await progress.load('real');

  const qs = listeningQuestions(lesson, 'meaning');
  assert.ok(qs.every((q) => audio.clips[q.audioWordId]), 'every listening question has audio');
  p = recordSkillResult(lessons as any, p, lesson.id, 'listening', scoreAnswers(qs, Object.fromEntries(qs.map((q) => [q.id, q.answerId]))));

  const w = lesson.words.find((x) => x.hanzi === '八')!;
  const said = await attemptSpeaking({ mic: 'ready', recognizer: fakeRecognizer('八'), audio: new Uint8Array(readFileSync(`content/audio/${w.id}.wav`)), expected: w.hanzi });
  assert.equal(said.kind === 'judged' && said.correct, true);
  p = recordSkillResult(lessons as any, p, lesson.id, 'speaking', { correct: 1, total: 1 });

  const items = readingExercise(lesson);
  p = recordSkillResult(lessons as any, p, lesson.id, 'reading', scoreReading(items, Object.fromEntries(items.map((i) => [i.id, i.answerId]))));

  const s = await strokes.strokes('八');
  assert.deepEqual(checkCharacter(s.medians, s.medians), { passed: true });
  p = recordSkillResult(lessons as any, p, lesson.id, 'writing', { correct: 1, total: 1 });
  p = { ...p, reviews: applyAnswer(p.reviews, w.id, true, '2030-01-01') };
  await progress.save('real', p);

  const saved = await progress.load('real');
  assert.equal(SKILLS.every((k) => saved.skillResults?.[lesson.id]?.[k]), true);
  assert.equal(lessonStatuses(lessons as any, saved)[lesson.id], 'done');
  assert.equal(dueQueue(saved.reviews, '2030-01-03').length, 1);
  assert.equal(attempts.length, before, 'no network attempts');
});
