// CORE-003
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCorrect, listeningQuestion, listeningQuestions, scoreAnswers, tonesOf } from '../../src/core/listening.ts';
import { lessons } from '../support/lessons.ts';

test('tonesOf reads tone marks, joined or spaced, and neutral syllables', () => {
  assert.deepEqual(tonesOf('nǐ hǎo'), [3, 3]);
  assert.deepEqual(tonesOf('xièxie'), [4, 5]);
  assert.deepEqual(tonesOf('zàijiàn'), [4, 4]);
  assert.deepEqual(tonesOf('mǐfàn'), [3, 4]);
  assert.deepEqual(tonesOf('shuǐ'), [3]);
  assert.deepEqual(tonesOf('chī'), [1]);
});

test('every question in every fixture lesson has the answer among 2+ unique options', () => {
  for (const lesson of lessons) for (const kind of ['word', 'meaning', 'tone'] as const) {
    for (const q of listeningQuestions(lesson, kind)) {
      const ids = q.options.map((o) => o.id);
      assert.ok(ids.includes(q.answerId), `${q.id} missing answer`);
      assert.equal(new Set(ids).size, ids.length, `${q.id} duplicate options`);
      assert.ok(ids.length >= 2, `${q.id} too few options`);
    }
  }
});

test('answers are marked right or wrong exactly as the key says (all fixture questions)', () => {
  for (const lesson of lessons) for (const kind of ['word', 'meaning', 'tone'] as const) {
    for (const q of listeningQuestions(lesson, kind)) {
      for (const o of q.options) assert.equal(isCorrect(q, o.id), o.id === q.answerId);
    }
  }
});

test('word and meaning questions use the lesson words', () => {
  const lesson = lessons[0];
  const q = listeningQuestion(lesson, 'w002', 'meaning');
  assert.equal(q.audioWordId, 'w002');
  assert.equal(q.options.find((o) => o.id === q.answerId)?.label, 'ขอบคุณ');
  const t = listeningQuestion(lesson, 'w001', 'tone');
  assert.equal(t.answerId, '3-3');
});

test('questions are deterministic and the score counts correct choices', () => {
  const qs = listeningQuestions(lessons[0], 'word');
  assert.deepEqual(qs, listeningQuestions(lessons[0], 'word'));
  const choices = Object.fromEntries(qs.map((q, i) => [q.id, i < 3 ? q.answerId : q.options.find((o) => o.id !== q.answerId)!.id]));
  assert.deepEqual(scoreAnswers(qs, choices), { correct: 3, total: 5 });
  assert.throws(() => listeningQuestion(lessons[0], 'zzz', 'word'), /unknown word/);
});
