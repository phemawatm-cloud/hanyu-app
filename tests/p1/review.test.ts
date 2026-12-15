// CORE-008 with a fake clock
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeClock } from '../../src/data/fake/index.ts';
import { addDays } from '../../src/core/dates.ts';
import { applyAnswer, dueQueue, INTERVAL_DAYS } from '../../src/core/review.ts';
import type { ReviewState } from '../../src/core/ports.ts';

test('intervals are 1, 2, 4, 8, 16 days', () => assert.deepEqual([...INTERVAL_DAYS], [1, 2, 4, 8, 16]));

test('addDays handles month and year ends and leap days', () => {
  assert.equal(addDays('2030-01-31', 1), '2030-02-01');
  assert.equal(addDays('2030-12-31', 1), '2031-01-01');
  assert.equal(addDays('2032-02-28', 1), '2032-02-29');
  assert.equal(addDays('2030-03-01', 16), '2030-03-17');
});

test('right answers climb box 1→5 and stay at 5; each is due after its box interval', () => {
  const clock = fakeClock('2030-01-01');
  let r: ReviewState[] = [];
  const seen: [number, string][] = [];
  for (let i = 0; i < 6; i++) {
    r = applyAnswer(r, 'w001', true, clock.today());
    seen.push([r[0].level, r[0].dueOn]);
  }
  assert.deepEqual(seen, [[2, '2030-01-03'], [3, '2030-01-05'], [4, '2030-01-09'], [5, '2030-01-17'], [5, '2030-01-17'], [5, '2030-01-17']]);
});

test('a wrong answer returns to box 1 and is due the next day', () => {
  let r: ReviewState[] = [{ wordId: 'w001', level: 4, dueOn: '2030-01-01' }];
  r = applyAnswer(r, 'w001', false, '2030-01-01');
  assert.deepEqual(r, [{ wordId: 'w001', level: 1, dueOn: '2030-01-02' }]);
  r = applyAnswer([], 'w009', false, '2030-01-01');
  assert.deepEqual(r, [{ wordId: 'w009', level: 1, dueOn: '2030-01-02' }]);
});

test('answering one word leaves the others untouched and does not mutate the input', () => {
  const start: ReviewState[] = [{ wordId: 'a', level: 2, dueOn: '2030-01-05' }, { wordId: 'b', level: 3, dueOn: '2030-01-06' }];
  const snapshot = structuredClone(start);
  const next = applyAnswer(start, 'a', true, '2030-01-05');
  assert.deepEqual(start, snapshot);
  assert.deepEqual(next.find((x) => x.wordId === 'b'), start[1]);
});

test('queue holds only due words, oldest first, then the lower (more-missed) box', () => {
  const reviews: ReviewState[] = [
    { wordId: 'late', level: 5, dueOn: '2030-01-10' },
    { wordId: 'old-high', level: 4, dueOn: '2030-01-01' },
    { wordId: 'old-low', level: 1, dueOn: '2030-01-01' },
    { wordId: 'today', level: 2, dueOn: '2030-01-05' },
  ];
  assert.deepEqual(dueQueue(reviews, '2030-01-05').map((r) => r.wordId), ['old-low', 'old-high', 'today']);
  assert.deepEqual(dueQueue(reviews, '2029-12-31'), []);
  assert.equal(dueQueue(reviews, '2030-01-10').length, 4);
});

test('a missed word comes back before the rest of the same day (wrong → due tomorrow, others later)', () => {
  let r: ReviewState[] = [];
  r = applyAnswer(r, 'miss', false, '2030-01-01');
  r = applyAnswer(r, 'hit', true, '2030-01-01');
  assert.deepEqual(dueQueue(r, '2030-01-02').map((x) => x.wordId), ['miss']);
  assert.deepEqual(dueQueue(r, '2030-01-03').map((x) => x.wordId), ['miss', 'hit']);
});
