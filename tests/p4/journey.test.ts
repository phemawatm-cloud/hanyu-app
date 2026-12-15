// P4 integration: the whole course in dry-run with synthetic learners and recorded (synthetic) clips as the microphone.
// Core, ui view-model code and data adapters run together; the real progress store must not change (acceptance for P4).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lessonStatuses, recordSkillResult } from '../../src/core/curriculum.ts';
import { gradeExam } from '../../src/core/exam.ts';
import { listeningQuestions, scoreAnswers } from '../../src/core/listening.ts';
import { createModeController } from '../../src/core/mode.ts';
import type { Lesson, Progress, SkillResult, Word } from '../../src/core/ports.ts';
import { readingExercise, scoreReading } from '../../src/core/reading.ts';
import { dueQueue } from '../../src/core/review.ts';
import { attemptSpeaking } from '../../src/core/speaking.ts';
import { progressSummary } from '../../src/core/summary.ts';
import { contentRepository } from '../../src/data/content/repository.ts';
import { voskRecognizer, type VoskModel } from '../../src/data/speech/vosk.ts';
import { backupGateway } from '../../src/data/storage/backup.ts';
import { memoryKv } from '../../src/data/storage/kv.ts';
import { progressKey, progressRepository, settingsRepository } from '../../src/data/storage/progress.ts';
import { strokeRepository } from '../../src/data/strokes/repository.ts';
import { buildExam } from '../../src/ui/exam.ts';
import { applyOutcomes, reviewCards, wordIdByChar } from '../../src/ui/viewmodels.ts';
import { createWritingSession } from '../../src/ui/writing-session.ts';
import { attempts } from '../support/guard.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const content = JSON.parse(read('content/hsk1.json'));
const official = JSON.parse(read('content/official-hsk1-level1.json'));
const lessons: Lesson[] = content.lessons;
const REAL = { schemaVersion: 1 as const, completedLessons: ['real-sentinel'], reviews: [{ wordId: 'w001', level: 3 as const, dueOn: '2031-05-05' }] };
const strokes = strokeRepository(async (f) => { try { return read(`content/strokes/${f}`); } catch { return undefined; } });
const clip = (w: Word) => new Uint8Array(readFileSync(`content/audio/${w.id}.wav`));

/** The microphone and recognizer for the test: a clip goes in, and the model "hears" what the synthetic learner says. */
function listener(say: () => string) {
  const model: VoskModel = { createSession: () => { let n = 0; return { acceptWaveform: (s) => { n = s.length; }, finalText: async () => (n > 0 ? say() : ''), remove() {} }; } };
  return voskRecognizer({ modelUrl: 'model-cn.bin', loadModel: async () => model });
}

async function drawn(char: string, perfect: boolean) {
  const { medians } = await strokes.strokes(char);
  const s = createWritingSession(medians);
  for (const m of medians) s.attempt((perfect ? m : [...m].reverse()).map(([x, y]) => [x, 900 - y] as [number, number]));
  return s;
}

async function runCourse(learner: 'strong' | 'weak') {
  const kv = memoryKv();
  const repo = progressRepository(kv);
  await repo.save('real', REAL);
  const realBefore = await kv.get(progressKey('real'));
  const mode = createModeController(repo);
  assert.equal(mode.mode, 'dry-run');
  let p: Progress = await mode.load();
  const today = '2031-01-01';
  let said = '';
  const recognizer = listener(() => said);
  const content2 = contentRepository(content, official);
  for (const l of lessons) {
    const lesson = (await content2.lesson(l.id))!;
    const right = learner === 'strong';
    // listening: choose the answer (strong) or the wrong option (weak)
    const qs = listeningQuestions(lesson, 'meaning').slice(0, 10);
    const choice = Object.fromEntries(qs.map((q) => [q.id, right ? q.answerId : q.options.find((o) => o.id !== q.answerId)!.id]));
    const lis = scoreAnswers(qs, choice);
    p = recordSkillResult(lessons, p, l.id, 'listening', lis);
    p = { ...p, reviews: applyOutcomes(p.reviews, qs.map((q) => ({ wordId: q.audioWordId, correct: choice[q.id] === q.answerId })), today) };
    // speaking: the clip of the model voice is the "microphone"; the weak learner says something else
    const sp: boolean[] = [];
    for (const w of lesson.words.slice(0, 5)) {
      said = right ? w.hanzi : '不是';
      const out = await attemptSpeaking({ mic: 'ready', recognizer, audio: clip(w), expected: w.hanzi });
      assert.equal(out.kind, 'judged');
      sp.push(out.kind === 'judged' && out.correct);
    }
    p = recordSkillResult(lessons, p, l.id, 'speaking', { correct: sp.filter(Boolean).length, total: sp.length });
    // reading
    const items = readingExercise(lesson).slice(0, 10);
    const rc = Object.fromEntries(items.map((i) => [i.id, right ? i.answerId : i.options.find((o) => o.id !== i.answerId)!.id]));
    p = recordSkillResult(lessons, p, l.id, 'reading', scoreReading(items, rc));
    // writing
    const chars = [...new Set(lesson.words.flatMap((w) => [...w.hanzi]))].slice(0, 8);
    const byChar = wordIdByChar(lesson);
    const wr: SkillResult = { correct: 0, total: chars.length };
    const outcomes = [];
    for (const c of chars) {
      const s = await drawn(c, right);
      const ok = s.done && s.mistakes === 0;
      if (ok) wr.correct++;
      if (byChar[c]) outcomes.push({ wordId: byChar[c], correct: ok });
    }
    p = recordSkillResult(lessons, p, l.id, 'writing', wr);
    p = { ...p, reviews: applyOutcomes(p.reviews, outcomes, today) };
    await mode.save(p); // saved after every lesson, as the app does
  }
  return { kv, repo, realBefore, mode, p, today };
}

test('P4: a strong learner finishes all 15 lessons in dry-run and the real store is untouched', async () => {
  attempts.length = 0;
  const { kv, repo, realBefore, p } = await runCourse('strong');
  assert.equal(p.completedLessons.length, 15);
  assert.deepEqual(Object.values(lessonStatuses(lessons, p)), Array(15).fill('done'));
  const s = progressSummary(p, lessons);
  assert.equal(s.completedLessons, 15);
  assert.ok(Object.values(s.skills).every((k) => k.percent === 100));
  assert.ok(p.reviews.length > 100, `review queue has ${p.reviews.length} words`);
  assert.equal(await kv.get(progressKey('real')), realBefore, 'the real progress changed');
  assert.deepEqual((await kv.keys()).sort(), [progressKey('dry-run'), progressKey('real')].sort());
  assert.deepEqual(await repo.load('dry-run'), p);
  assert.deepEqual(attempts, []);
});

test('P4: progress survives closing and reopening, and today / review screens read it', async () => {
  const { kv, today } = await runCourse('strong');
  const reopened = createModeController(progressRepository(kv));
  const p = await reopened.load();
  assert.equal(p.completedLessons.length, 15);
  assert.equal(reviewCards(lessons, p, today).length, 0, 'everything is due later');
  const tomorrow = reviewCards(lessons, p, '2031-02-01');
  assert.ok(tomorrow.length > 100);
  assert.ok(tomorrow.every((c) => c.reviewed === false), 'cards carry the unreviewed flag (UI-004)');
  assert.ok(dueQueue(p.reviews, '2031-02-01').length >= tomorrow.length);
});

test('P4: a weak learner does not complete weak skills into a pass; wrong words come back first (CORE-008)', async () => {
  const { p } = await runCourse('weak');
  assert.equal(progressSummary(p, lessons).skills.listening.percent, 0);
  assert.ok(p.reviews.every((r) => r.level === 1), 'every answer was wrong, so everything is in box 1');
  assert.ok(dueQueue(p.reviews, '2031-01-02').length === p.reviews.length);
});

test('P4: the final exam (CORE-011 / KPI-01) passes for a strong learner and fails on one weak skill', () => {
  const plan = buildExam(lessons);
  const full = { listening: plan.listening.length, speaking: plan.speaking.length, reading: plan.reading.length, writing: plan.writing.length };
  const all = (f: (n: number) => number) => ({ listening: { correct: f(full.listening), total: full.listening }, speaking: { correct: f(full.speaking), total: full.speaking }, reading: { correct: f(full.reading), total: full.reading }, writing: { correct: f(full.writing), total: full.writing } });
  assert.equal(gradeExam(all((n) => n)).passed, true);
  const weakSpeaking = all((n) => n);
  weakSpeaking.speaking.correct = 0; // overall stays above 80% but one skill is under 60%
  const g = gradeExam(weakSpeaking);
  assert.equal(g.overallOk, true);
  assert.deepEqual(g.weakSkills, ['speaking']);
  assert.equal(g.passed, false);
});

test('P4: backup of the real store carries no dry-run progress; leaving dry-run keeps the dry-run data apart (DATA-007)', async () => {
  const { kv, repo, mode } = await runCourse('strong');
  await settingsRepository(kv).save({ schemaVersion: 1, dryRunPromptAnswered: true, mode: 'dry-run' });
  const file = await backupGateway(kv, '0.4.0-p4').export();
  assert.ok(file.includes('real-sentinel'));
  assert.ok(!file.includes('"L15"'));
  const dryBefore = await kv.get(progressKey('dry-run'));
  assert.equal(mode.leaveDryRun(false), 'dry-run');
  assert.equal(mode.leaveDryRun(true), 'real');
  await mode.save({ ...(await mode.load()), completedLessons: ['real-after'] });
  assert.equal(await kv.get(progressKey('dry-run')), dryBefore, 'dry-run data must not change while in real mode');
  assert.deepEqual((await repo.load('real')).completedLessons, ['real-after']);
});
