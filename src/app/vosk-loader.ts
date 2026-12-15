// Browser-only: loads the Vosk WebAssembly build and the speech model from the app's own files (DATA-006).
import type { VoskModel } from '../data/speech/vosk.ts';
import { asset } from './paths.ts';

export const modelUrl = () => asset('content/model/model-cn.bin');
export const voskScript = () => asset('content/model/vosk.js');

interface KaldiRecognizer {
  on(event: 'result' | 'error', listener: (m: any) => void): void;
  acceptWaveformFloat(samples: Float32Array, sampleRate: number): void;
  retrieveFinalResult(): void; remove(): void;
}
interface VoskGlobal { createModel(url: string): Promise<{ KaldiRecognizer: new (rate: number) => KaldiRecognizer; terminate(): void }> }

let scriptLoaded: Promise<void> | undefined;
function loadScript(src: string): Promise<void> {
  scriptLoaded ??= new Promise((resolve, reject) => {
    const s = Object.assign(document.createElement('script'), { src, async: true });
    s.onload = () => resolve(); s.onerror = () => { scriptLoaded = undefined; reject(new Error('vosk script')); };
    document.head.append(s);
  });
  return scriptLoaded;
}

/** Adapts vosk-browser to the small VoskModel contract of the data layer. */
export async function loadVoskModel(url: string): Promise<VoskModel> {
  await loadScript(voskScript());
  const model = await (globalThis as unknown as { Vosk: VoskGlobal }).Vosk.createModel(url);
  return {
    createSession(sampleRate) {
      const rec = new model.KaldiRecognizer(sampleRate);
      let result: Promise<string> | undefined;
      return {
        acceptWaveform(samples, rate) {
          result = new Promise<string>((resolve, reject) => {
            rec.on('result', (m) => resolve(String(m.result?.text ?? '')));
            rec.on('error', (m) => reject(new Error(String(m.error))));
          });
          rec.acceptWaveformFloat(samples, rate); rec.retrieveFinalResult();
        },
        finalText: () => result ?? Promise.resolve(''),
        remove: () => rec.remove(),
      };
    },
  };
}
