// CORE-009, CORE-010
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeProgress } from '../../src/data/fake/index.ts';
import { recordSkillResult } from '../../src/core/curriculum.ts';
import { createModeController } from '../../src/core/mode.ts';
import { lessonSummary, progressSummary } from '../../src/core/summary.ts';
import { emptyProgress, lessons } from '../support/lessons.ts';

test('CORE-009: lesson and skill numbers match the recorded results', () => {
  let p = emptyProgress();
  p = recordSkillResult(lessons, p, 'fx-01', 'listening', { correct: 4, total: 5 });
  p = recordSkillResult(lessons, p, 'fx-01', 'speaking', { correct: 3, total: 5 });
  p = recordSkillResult(lessons, p, 'fx-01', 'reading', { correct: 5, total: 5 });
  assert.deepEqual(lessonSummary(p, 'fx-01'), {
    listening: { correct: 4, total: 5, percent: 80 }, speaking: { correct: 3, total: 5, percent: 60 },
    reading: { correct: 5, total: 5, percent: 100 }, writing: undefined,
  });
  p = recordSkillResult(lessons, p, 'fx-01', 'writing', { correct: 1, total: 5 });
  p = recordSkillResult(lessons, p, 'fx-02', 'listening', { correct: 2, total: 5 });
  const s = progressSummary(p, lessons);
  assert.equal(s.completedLessons, 1);
  assert.equal(s.totalLessons, 2);
  assert.deepEqual(s.skills.listening, { correct: 6, total: 10, percent: 60 });
  assert.deepEqual(s.skills.writing, { correct: 1, total: 5, percent: 20 });
  assert.equal(s.skills.speaking.percent, 60);
});

test('CORE-009: no results gives empty numbers, not zeros', () => {
  const s = progressSummary(emptyProgress(), lessons);
  assert.equal(s.completedLessons, 0);
  assert.equal(s.skills.reading.percent, undefined);
  assert.equal(lessonSummary(emptyProgress(), 'fx-01').listening, undefined);
});

test('CORE-010: starts in dry-run; activity there leaves the real store unchanged', async () => {
  const repo = fakeProgress();
  const ctl = createModeController(repo);
  assert.equal(ctl.mode, 'dry-run');
  const before = await repo.load('real');
  await ctl.save(recordSkillResult(lessons, await ctl.load(), 'fx-01', 'reading', { correct: 3, total: 5 }));
  assert.deepEqual(await repo.load('real'), before);
  assert.equal((await repo.load('dry-run')).skillResults?.['fx-01'].reading?.correct, 3);
});

test('CORE-010: leaving dry-run needs an explicit yes; real data is then separate', async () => {
  const repo = fakeProgress();
  const ctl = createModeController(repo);
  assert.equal(ctl.leaveDryRun(false), 'dry-run');
  assert.equal(ctl.leaveDryRun(undefined as unknown as boolean), 'dry-run');
  await ctl.save({ ...emptyProgress(), completedLessons: ['fx-01'] });
  assert.equal(ctl.leaveDryRun(true), 'real');
  assert.deepEqual(await ctl.load(), emptyProgress());
  assert.equal(ctl.enterDryRun(), 'dry-run');
  assert.deepEqual((await ctl.load()).completedLessons, ['fx-01']);
});

test('CORE-010: asks once when the first lesson starts, not again after it is answered', () => {
  const ctl = createModeController(fakeProgress());
  assert.equal(ctl.shouldAskToLeaveDryRun(), true);
  assert.equal(ctl.shouldAskToLeaveDryRun(), false);
  const answered = createModeController(fakeProgress(), { promptAnswered: true });
  assert.equal(answered.shouldAskToLeaveDryRun(), false);
  const real = createModeController(fakeProgress());
  real.leaveDryRun(true);
  assert.equal(real.shouldAskToLeaveDryRun(), false);
});

test('DEC-063: a remembered mode is restored; dry-run stays the default; leaving still needs confirm', async () => {
  const repo = fakeProgress();
  assert.equal(createModeController(repo).mode, 'dry-run');
  const real = createModeController(repo, { initialMode: 'real', promptAnswered: true });
  assert.equal(real.mode, 'real');
  assert.equal(real.shouldAskToLeaveDryRun(), false);
  assert.equal(real.enterDryRun(), 'dry-run');
  assert.equal(createModeController(repo, { initialMode: 'dry-run' }).leaveDryRun(false), 'dry-run');
});
