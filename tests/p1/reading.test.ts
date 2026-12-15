// CORE-004
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultReadingView, readingDisplay, readingExercise, scoreReading } from '../../src/core/reading.ts';
import { lessons } from '../support/lessons.ts';

test('every fixture lesson has a reading exercise with one item per word', () => {
  for (const lesson of lessons) {
    const items = readingExercise(lesson);
    assert.equal(items.length, lesson.words.length);
    for (const it of items) assert.ok(it.options.some((o) => o.id === it.answerId));
  }
});

test('score matches the answers given', () => {
  const items = readingExercise(lessons[1]);
  const all = Object.fromEntries(items.map((i) => [i.id, i.answerId]));
  assert.deepEqual(scoreReading(items, all), { correct: 5, total: 5 });
  assert.deepEqual(scoreReading(items, { ...all, [items[0].id]: 'x', [items[1].id]: 'y' }), { correct: 3, total: 5 });
  assert.deepEqual(scoreReading(items, {}), { correct: 0, total: 5 });
});

test('pinyin and Thai can be switched off independently', () => {
  const w = lessons[0].words[0];
  assert.deepEqual(readingDisplay(w, defaultReadingView), { hanzi: '你好', pinyin: 'nǐ hǎo', thai: 'สวัสดี' });
  assert.deepEqual(readingDisplay(w, { showPinyin: false, showThai: true }), { hanzi: '你好', pinyin: undefined, thai: 'สวัสดี' });
  assert.deepEqual(readingDisplay(w, { showPinyin: true, showThai: false }), { hanzi: '你好', pinyin: 'nǐ hǎo', thai: undefined });
});
