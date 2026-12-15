// Composition root: the only place that connects ui, core and data (GOV-002).
import { mount } from 'svelte';
import { createModeController } from '../core/mode.ts';
import type { Lesson, Progress } from '../core/ports.ts';
import { contentRepository } from '../data/content/repository.ts';
import { voskRecognizer } from '../data/speech/vosk.ts';
import { backupGateway } from '../data/storage/backup.ts';
import { indexedDbKv } from '../data/storage/kv.ts';
import { progressRepository, settingsRepository } from '../data/storage/progress.ts';
import { strokeRepository } from '../data/strokes/repository.ts';
import type { Services } from '../ui/services.ts';
import App from '../ui/App.svelte';
import '../ui/app.css';
import * as io from './browser-io.ts';
import { installNetworkGuard } from './guard.ts';
import { asset } from './paths.ts';
import { registerOffline } from './offline.ts';
import { loadVoskModel, modelUrl } from './vosk-loader.ts';

const APP_VERSION = '0.4.0-p4';
installNetworkGuard();

async function boot() {
  const target = document.getElementById('app')!;
  try {
    const get = (p: string) => fetch(asset(p)).then((r) => { if (!r.ok) throw new Error(p); return r.json(); });
    const [content, official] = await Promise.all([get('content/hsk1.json'), get('content/official-hsk1-level1.json')]);
    const repo = contentRepository(content, official); // refuses a corrupt content file
    const kv = indexedDbKv();
    const progressRepo = progressRepository(kv);
    const settings = settingsRepository(kv);
    const saved = await settings.load();
    const mode = createModeController(progressRepo, { promptAnswered: saved.dryRunPromptAnswered || saved.mode === 'real', initialMode: saved.mode });
    const strokes = strokeRepository(async (f) => { const r = await fetch(asset(`content/strokes/${f}`)); return r.ok ? r.text() : undefined; });
    const offline = await registerOffline(modelUrl());
    const lessons: Lesson[] = content.lessons;
    const services: Services = {
      appVersion: APP_VERSION, contentVersion: repo.contentVersion, mode, settings, backup: backupGateway(kv, APP_VERSION),
      recognizer: voskRecognizer({ modelUrl: modelUrl(), origin: location.origin, loadModel: loadVoskModel }), // the model is the app's own file (DATA-006)
      today: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
      loadLessons: async () => lessons,
      loadProgress: () => mode.load() as Promise<Progress>,
      saveProgress: (p) => mode.save(p),
      playAudio: io.playClip, micState: io.micState, requestMic: io.requestMic, record: io.record,
      loadStrokes: (c) => strokes.strokes(c), saveTextFile: io.saveTextFile, copyText: io.copyText,
      speechModel: offline.speechModel, prepareSpeechModel: offline.prepareSpeechModel,
      onUpdateAvailable: offline.onUpdateAvailable, applyUpdate: offline.applyUpdate,
    };
    // Test hook, development server only: lets the browser checks replace the microphone with a recorded clip.
    if (import.meta.env.DEV) (window as unknown as { __hanyuServices: Services }).__hanyuServices = services;
    mount(App, { target, props: { services } });
  } catch (e) {
    target.innerHTML = '<div class="shell"><h1>พู่กันจีน</h1><div class="notice err" role="alert"><strong>⚠ เปิดแอปไม่ได้</strong><p>โหลดเนื้อหาไม่สำเร็จหรือไฟล์เนื้อหาเสียหาย ลองรีเฟรชหน้านี้</p></div></div>';
    console.error(e);
  }
}
void boot();
