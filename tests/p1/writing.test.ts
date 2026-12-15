// CORE-007 (synthetic strokes in a 1024 box; y grows upward like the hanzi-writer-data medians)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCharacter, checkStroke, hint, type Stroke } from '../../src/core/writing.ts';

// 十: stroke 1 horizontal left→right, stroke 2 vertical top→bottom.
const templates: Stroke[] = [[[200, 500], [500, 500], [800, 500]], [[500, 800], [500, 500], [500, 200]]];
const horizontal: Stroke = [[210, 505], [500, 495], [790, 500]];
const vertical: Stroke = [[505, 790], [500, 500], [495, 210]];

test('strokes drawn in the right order and direction pass', () => {
  assert.deepEqual(checkCharacter(templates, [horizontal, vertical]), { passed: true });
  assert.deepEqual(checkStroke(templates, 0, horizontal), { ok: true });
});

test('wrong order does not pass', () => {
  assert.deepEqual(checkStroke(templates, 0, vertical), { ok: false, reason: 'wrong-order' });
  const r = checkCharacter(templates, [vertical, horizontal]);
  assert.deepEqual(r, { passed: false, strokeIndex: 0, reason: 'wrong-order' });
});

test('wrong direction does not pass', () => {
  const reversed: Stroke = [...horizontal].reverse();
  assert.deepEqual(checkStroke(templates, 0, reversed), { ok: false, reason: 'wrong-direction' });
  assert.deepEqual(checkCharacter(templates, [horizontal, [...vertical].reverse()]), { passed: false, strokeIndex: 1, reason: 'wrong-direction' });
});

test('DEC-050: direction tolerance is 45 degrees', () => {
  const at = (deg: number): Stroke => {
    const r = (deg * Math.PI) / 180, len = 600;
    return [[200, 500], [200 + (len / 2) * Math.cos(r), 500 + (len / 2) * Math.sin(r)], [200 + len * Math.cos(r), 500 + len * Math.sin(r)]];
  };
  // Make the template wide so the ends still match the drawn stroke within the match radius.
  const wide: Stroke[] = [[[200, 500], [500, 500], [800, 500]]];
  const ok44 = checkStroke(wide, 0, at(44), 1024 * 4);
  const bad46 = checkStroke(wide, 0, at(46), 1024 * 4);
  assert.deepEqual(ok44, { ok: true });
  assert.equal(bad46.ok, false);
  assert.equal(!bad46.ok && bad46.reason, 'wrong-direction');
});

test('a stroke in the wrong place, a tap, or a missing/extra stroke does not pass', () => {
  const far: Stroke = [[200, 900], [500, 900], [800, 900]];
  assert.deepEqual(checkStroke(templates, 0, far), { ok: false, reason: 'off-target' });
  assert.deepEqual(checkStroke(templates, 0, [[500, 500]]), { ok: false, reason: 'too-short' });
  assert.deepEqual(checkStroke(templates, 0, [[500, 500], [505, 500]]), { ok: false, reason: 'too-short' });
  assert.equal(checkCharacter(templates, [horizontal]).passed, false);
  assert.equal(checkCharacter(templates, [horizontal, vertical, horizontal]).passed, false);
});

test('hint returns the next template stroke and nothing when finished', () => {
  assert.deepEqual(hint(templates, 1), templates[1]);
  assert.equal(hint(templates, 2), undefined);
});
