// CORE-005, CORE-006
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeRecognizer } from '../../src/data/fake/index.ts';
import { attemptSpeaking, judgeSpoken, normalizeSpoken, selfRatingResult, TONE_NOTICE_TH } from '../../src/core/speaking.ts';
import type { SpeechRecognizer } from '../../src/core/ports.ts';

const audio = new Uint8Array([0]);

test('CORE-005 / DEC-048: correct only when every character matches (spaces and punctuation ignored)', () => {
  assert.equal(judgeSpoken('你好', '你好'), true);
  assert.equal(judgeSpoken('你好', ' 你 好。'), true);
  assert.equal(judgeSpoken('我是学生', '我是学'), false);
  assert.equal(judgeSpoken('我是学生', '我是学校'), false);
  assert.equal(judgeSpoken('你好', ''), false);
  assert.equal(judgeSpoken('', ''), false);
  assert.equal(normalizeSpoken('你叫什么名字？'), '你叫什么名字');
});

test('CORE-005: judged outcome always tells the learner tones are not scored', async () => {
  const ok = await attemptSpeaking({ mic: 'ready', recognizer: fakeRecognizer('谢谢'), audio, expected: '谢谢' });
  assert.deepEqual(ok, { kind: 'judged', correct: true, heard: '谢谢', noteTh: TONE_NOTICE_TH });
  const bad = await attemptSpeaking({ mic: 'ready', recognizer: fakeRecognizer('鞋'), audio, expected: '谢谢' });
  assert.equal(bad.kind === 'judged' && bad.correct, false);
  assert.match(TONE_NOTICE_TH, /ไม่ได้ให้คะแนนวรรณยุกต์/);
});

test('CORE-006: no mic or denied permission goes to self rating without calling the recognizer', async () => {
  let called = 0;
  const spy: SpeechRecognizer = { recognize: async () => { called++; return ''; } };
  for (const mic of ['no-mic', 'denied'] as const) {
    const r = await attemptSpeaking({ mic, recognizer: spy, audio, expected: '你好' });
    assert.equal(r.kind, 'self-rating');
    assert.equal(r.kind === 'self-rating' && r.reason, mic);
    assert.ok(r.kind === 'self-rating' && r.messageTh.length > 0);
  }
  assert.equal(called, 0);
});

test('CORE-006: recognizer error or hang goes to self rating and does not freeze', async () => {
  const broken: SpeechRecognizer = { recognize: async () => { throw new Error('model failed'); } };
  const hung: SpeechRecognizer = { recognize: () => new Promise<string>(() => {}) };
  const a = await attemptSpeaking({ mic: 'ready', recognizer: broken, audio, expected: '你好' });
  assert.equal(a.kind === 'self-rating' && a.reason, 'recognizer-failed');
  const b = await attemptSpeaking({ mic: 'ready', recognizer: hung, audio, expected: '你好', timeoutMs: 20 });
  assert.equal(b.kind === 'self-rating' && b.reason, 'timeout');
});

test('CORE-006: self rating gives a result from the learner answer', () => {
  assert.deepEqual(selfRatingResult(true), { kind: 'self-rated', correct: true });
  assert.deepEqual(selfRatingResult(false), { kind: 'self-rated', correct: false });
});
