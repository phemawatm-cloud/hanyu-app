// CORE-001, CORE-002
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curriculumIssues, lessonStatuses, missingWords, nextLessonId, recordSkillResult, SKILLS } from '../../src/core/curriculum.ts';
import { emptyProgress, lessons } from '../support/lessons.ts';

test('CORE-001: reports official words no lesson teaches', () => {
  assert.deepEqual(missingWords(['你好', '水', '猫'], lessons), ['猫']);
  assert.deepEqual(missingWords(['你好', '水'], lessons), []);
});

test('CORE-002: only the first lesson is open at the start', () => {
  assert.deepEqual(lessonStatuses(lessons, emptyProgress()), { 'fx-01': 'open', 'fx-02': 'locked' });
  assert.equal(nextLessonId(lessons, emptyProgress()), 'fx-01');
});

test('CORE-002: a locked lesson cannot record results', () => {
  assert.throws(() => recordSkillResult(lessons, emptyProgress(), 'fx-02', 'listening', { correct: 1, total: 1 }), /locked/);
});

test('CORE-002 / DEC-051: lesson completes only after all four skills have a result, then opens the next', () => {
  let p = emptyProgress();
  for (const s of SKILLS.slice(0, 3)) {
    p = recordSkillResult(lessons, p, 'fx-01', s, { correct: 0, total: 5 });
    assert.equal(lessonStatuses(lessons, p)['fx-01'], 'open');
  }
  p = recordSkillResult(lessons, p, 'fx-01', 'writing', { correct: 0, total: 5 });
  assert.deepEqual(lessonStatuses(lessons, p), { 'fx-01': 'done', 'fx-02': 'open' });
  assert.equal(nextLessonId(lessons, p), 'fx-02');
  assert.deepEqual(p.completedLessons, ['fx-01']);
});

test('CORE-002: recording does not change the input and keeps the latest attempt', () => {
  const p0 = emptyProgress();
  const p1 = recordSkillResult(lessons, p0, 'fx-01', 'reading', { correct: 2, total: 5 });
  const p2 = recordSkillResult(lessons, p1, 'fx-01', 'reading', { correct: 4, total: 5 });
  assert.equal(p0.skillResults, undefined);
  assert.deepEqual(p1.skillResults?.['fx-01'].reading, { correct: 2, total: 5 });
  assert.deepEqual(p2.skillResults?.['fx-01'].reading, { correct: 4, total: 5 });
});

test('CORE-002: invalid results are refused', () => {
  assert.throws(() => recordSkillResult(lessons, emptyProgress(), 'fx-01', 'reading', { correct: 6, total: 5 }), /invalid/);
  assert.throws(() => recordSkillResult(lessons, emptyProgress(), 'nope', 'reading', { correct: 1, total: 5 }), /unknown lesson/);
});

test('CORE-002: curriculum shape check expects 15 lessons and unique ids', () => {
  assert.deepEqual(curriculumIssues(lessons, 2), []);
  assert.match(curriculumIssues(lessons).join(), /expected 15 lessons, got 2/);
  assert.match(curriculumIssues([lessons[0], lessons[0]], 2).join(), /duplicate lesson id fx-01/);
});
