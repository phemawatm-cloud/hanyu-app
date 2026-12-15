// DATA-005, DATA-006
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { attemptSpeaking } from '../../src/core/speaking.ts';
import { RecognizerError } from '../../src/core/errors.ts';
import { assertLocalModelUrl, decodeWav, resample, voskRecognizer, type VoskModel } from '../../src/data/speech/vosk.ts';
import { attempts } from '../support/guard.ts';

const wav = new Uint8Array(readFileSync('fixtures/tone.wav'));

function fakeModel(log: string[], text = '你好'): VoskModel {
  return {
    createSession(rate) {
      log.push(`session@${rate}`);
      let got = 0;
      return {
        acceptWaveform(samples, r) { got = samples.length; log.push(`audio ${r}Hz ${samples.length > 0 ? 'ok' : 'empty'}`); },
        finalText: async () => (got > 0 ? text : ''),
        remove() { log.push('removed'); },
      };
    },
  };
}

test('DATA-006: the model must be a local file; remote addresses are refused before anything loads', () => {
  assert.doesNotThrow(() => assertLocalModelUrl('model-cn.tar.gz'));
  assert.doesNotThrow(() => assertLocalModelUrl('/models/model-cn.tar.gz', 'https://app.example'));
  assert.doesNotThrow(() => assertLocalModelUrl('https://app.example/m.tar.gz', 'https://app.example'));
  for (const bad of ['https://models.example.org/m.tar.gz', '//evil.example/m.tar.gz', 'http://app.example:8080/m']) {
    assert.throws(() => assertLocalModelUrl(bad, 'https://app.example'), (e: unknown) => e instanceof RecognizerError && e.code === 'remote-model', bad);
  }
  assert.throws(() => voskRecognizer({ modelUrl: 'https://x.example/m', loadModel: async () => fakeModel([]) }), /remote-model/);
});

test('DATA-006: recognition works through the core speaking flow with no network attempts', async () => {
  const log: string[] = [];
  let loads = 0;
  const rec = voskRecognizer({ modelUrl: 'model-cn.tar.gz', loadModel: async () => { loads++; return fakeModel(log); } });
  const before = attempts.length;
  const r1 = await attemptSpeaking({ mic: 'ready', recognizer: rec, audio: wav, expected: '你好' });
  const r2 = await attemptSpeaking({ mic: 'ready', recognizer: rec, audio: wav, expected: '再见' });
  assert.equal(r1.kind === 'judged' && r1.correct, true);
  assert.equal(r2.kind === 'judged' && r2.correct, false);
  assert.equal(loads, 1, 'the model loads once');
  assert.equal(attempts.length, before);
});

test('DATA-005: every session is removed after use, also when recognition fails; audio is never stored', async () => {
  const log: string[] = [];
  const broken: VoskModel = { createSession() { return { acceptWaveform() { throw new Error('boom'); }, finalText: async () => '', remove() { log.push('removed'); } }; } };
  const rec = voskRecognizer({ modelUrl: 'm.tar.gz', loadModel: async () => broken });
  await assert.rejects(rec.recognize(wav), /boom/);
  assert.deepEqual(log, ['removed']);
  const ok: string[] = [];
  await voskRecognizer({ modelUrl: 'm.tar.gz', loadModel: async () => fakeModel(ok) }).recognize(wav);
  assert.equal(ok[ok.length - 1], 'removed');
  // The adapter has no storage dependency at all: nothing in it can write the audio anywhere.
  assert.equal(/localStorage|indexedDB|writeFile|caches\./i.test(readFileSync('src/data/speech/vosk.ts', 'utf8')), false);
});

test('model load failure is "not ready" and is retried on the next try', async () => {
  let tries = 0;
  const rec = voskRecognizer({ modelUrl: 'm.tar.gz', loadModel: async () => { if (++tries === 1) throw new Error('missing'); return fakeModel([]); } });
  await assert.rejects(rec.recognize(wav), (e: unknown) => e instanceof RecognizerError && e.code === 'not-ready');
  assert.equal(await rec.recognize(wav), '你好');
  // And the speaking flow turns the failure into the self-rating fallback (CORE-006).
  let n = 0;
  const flaky = voskRecognizer({ modelUrl: 'm.tar.gz', loadModel: async () => { if (++n === 1) throw new Error('missing'); return fakeModel([]); } });
  const out = await attemptSpeaking({ mic: 'ready', recognizer: flaky, audio: wav, expected: '你好' });
  assert.equal(out.kind === 'self-rating' && out.reason, 'recognizer-failed');
});

test('WAV decoding: fixture files decode, resampling gives 16 kHz, bad input is refused', () => {
  const d = decodeWav(wav);
  assert.ok(d.sampleRate > 0 && d.samples.length > 0);
  const r = resample(d.samples, d.sampleRate, 16000);
  assert.equal(r.length, Math.round((d.samples.length * 16000) / d.sampleRate));
  assert.equal(resample(d.samples, 16000).length, d.samples.length);
  assert.throws(() => decodeWav(new Uint8Array([1, 2, 3])), /bad-audio/);
  assert.throws(() => decodeWav(new Uint8Array(100)), /bad-audio/);
});
