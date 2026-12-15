// DATA-005 / DATA-006: speech recognition runs in the browser through a local model; audio stays in memory only.
import { RecognizerError } from '../../core/errors.ts';
import type { SpeechRecognizer } from '../../core/ports.ts';

export interface VoskSession { acceptWaveform(samples: Float32Array, sampleRate: number): void; finalText(): Promise<string>; remove(): void }
export interface VoskModel { createSession(sampleRate: number): VoskSession }

const TARGET_RATE = 16000;

/** Only the app's own files may be used as the model: a relative path or the same origin. Nothing leaves the device. */
export function assertLocalModelUrl(url: string, origin = 'https://app.invalid'): void {
  let u: URL;
  try { u = new URL(url, origin); } catch { throw new RecognizerError('remote-model', url); }
  if (u.origin !== new URL(origin).origin) throw new RecognizerError('remote-model', url);
}

/** 16-bit PCM WAV (mono, or stereo averaged) to float samples. */
export function decodeWav(bytes: Uint8Array): { samples: Float32Array; sampleRate: number } {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o: number) => String.fromCharCode(...bytes.subarray(o, o + 4));
  if (bytes.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new RecognizerError('bad-audio', 'not a WAV file');
  let o = 12, channels = 0, rate = 0, bits = 0, format = 0, dataAt = -1, dataLen = 0;
  while (o + 8 <= bytes.length) {
    const id = tag(o), len = v.getUint32(o + 4, true);
    if (id === 'fmt ') { format = v.getUint16(o + 8, true); channels = v.getUint16(o + 10, true); rate = v.getUint32(o + 12, true); bits = v.getUint16(o + 22, true); }
    if (id === 'data') { dataAt = o + 8; dataLen = Math.min(len, bytes.length - dataAt); break; }
    o += 8 + len + (len % 2);
  }
  if (dataAt < 0 || format !== 1 || bits !== 16 || (channels !== 1 && channels !== 2) || rate <= 0) throw new RecognizerError('bad-audio', 'need 16-bit PCM');
  const frames = Math.floor(dataLen / (2 * channels));
  const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++) sum += v.getInt16(dataAt + (i * channels + c) * 2, true);
    out[i] = sum / channels / 32768;
  }
  return { samples: out, sampleRate: rate };
}

export function resample(samples: Float32Array, from: number, to = TARGET_RATE): Float32Array {
  if (from === to) return samples;
  const n = Math.max(1, Math.round((samples.length * to) / from)), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const pos = (i * from) / to, i0 = Math.floor(pos), i1 = Math.min(i0 + 1, samples.length - 1), f = pos - i0;
    out[i] = samples[i0] * (1 - f) + samples[i1] * f;
  }
  return out;
}

export function voskRecognizer(opts: { modelUrl: string; origin?: string; loadModel(url: string): Promise<VoskModel> }): SpeechRecognizer {
  assertLocalModelUrl(opts.modelUrl, opts.origin);
  let model: Promise<VoskModel> | undefined;
  return {
    async recognize(audio) {
      const wav = decodeWav(audio);
      model ??= opts.loadModel(opts.modelUrl);
      let m: VoskModel;
      try { m = await model; } catch (e) { model = undefined; throw new RecognizerError('not-ready', String(e)); }
      const session = m.createSession(TARGET_RATE);
      try {
        session.acceptWaveform(resample(wav.samples, wav.sampleRate), TARGET_RATE);
        return await session.finalText();
      } finally {
        session.remove(); // the session and the samples go out of scope here; nothing is written anywhere
      }
    },
  };
}
