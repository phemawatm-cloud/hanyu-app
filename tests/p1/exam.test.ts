// CORE-011 / KPI-01 / DEC-039 / DEC-049
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradeExam } from '../../src/core/exam.ts';
import type { Skill, SkillResult } from '../../src/core/ports.ts';

const hundred = (l: number, s: number, r: number, w: number): Record<Skill, SkillResult> => ({
  listening: { correct: l, total: 100 }, speaking: { correct: s, total: 100 }, reading: { correct: r, total: 100 }, writing: { correct: w, total: 100 },
});

test('overall 79% fails and 80% passes', () => {
  const at79 = gradeExam(hundred(79, 79, 79, 79));
  assert.equal(at79.overallPercent, 79);
  assert.equal(at79.overallOk, false);
  assert.equal(at79.passed, false);
  const at80 = gradeExam(hundred(80, 80, 80, 80));
  assert.equal(at80.overallPercent, 80);
  assert.equal(at80.passed, true);
});

test('a skill at 59% fails even when overall is above 80%, and 60% passes', () => {
  const low = gradeExam(hundred(100, 100, 100, 59)); // overall 89.75%
  assert.equal(low.overallOk, true);
  assert.deepEqual(low.weakSkills, ['writing']);
  assert.equal(low.passed, false);
  const edge = gradeExam(hundred(100, 100, 100, 60));
  assert.deepEqual(edge.weakSkills, []);
  assert.equal(edge.passed, true);
});

test('overall is all correct ÷ all questions, not the mean of skills (DEC-049)', () => {
  // 42/70 = 60% overall, while the mean of the four skill percentages would be 82.5%: the two formulas disagree here.
  const r = gradeExam({
    listening: { correct: 10, total: 10 }, speaking: { correct: 10, total: 10 }, reading: { correct: 10, total: 10 }, writing: { correct: 12, total: 40 },
  });
  assert.equal(r.overallPercent, 42 / 70 * 100);
  assert.equal(r.overallOk, false);
});

test('invalid input is refused', () => {
  assert.throws(() => gradeExam({ ...hundred(1, 1, 1, 1), listening: { correct: 5, total: 0 } }), /invalid exam result/);
  assert.throws(() => gradeExam({ ...hundred(1, 1, 1, 1), reading: { correct: 101, total: 100 } }), /invalid exam result/);
});
