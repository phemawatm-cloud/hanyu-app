// Browser-only: service worker registration, update notice, and the one-time preparation of the speech model.
export interface Offline {
  speechModel(): 'ready' | 'first-load';
  prepareSpeechModel(): Promise<void>;
  onUpdateAvailable(callback: () => void): void;
  applyUpdate(): Promise<void>;
}

const MODEL_CACHE = 'hanyu-model-v1'; // same name as in sw.js

export async function registerOffline(modelUrl: string): Promise<Offline> {
  const listeners: (() => void)[] = [];
  let waiting: ServiceWorker | null = null;
  const supported = 'serviceWorker' in navigator && import.meta.env.PROD;
  let modelReady = !supported; // without a service worker (development) the model is read straight from the server
  if (supported) {
    try { modelReady = !!(await (await caches.open(MODEL_CACHE)).match(modelUrl)); } catch { modelReady = false; }
    const notify = (w: ServiceWorker | null) => { if (w && navigator.serviceWorker.controller) { waiting = w; listeners.forEach((f) => f()); } };
    try {
      const reg = await navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href, { scope: new URL('./', document.baseURI).pathname });
      notify(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') notify(w); }); });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
    } catch { /* offline use is lost, the app still works while online */ }
  }
  return {
    speechModel: () => (modelReady ? 'ready' : 'first-load'),
    async prepareSpeechModel() {
      const res = await fetch(modelUrl); // the service worker keeps a copy
      if (!res.ok) throw new Error('model');
      await res.arrayBuffer();
      if (supported) { const hit = await (await caches.open(MODEL_CACHE)).match(modelUrl); modelReady = !!hit; if (!hit) throw new Error('model not kept'); } else modelReady = true;
    },
    onUpdateAvailable: (cb) => { listeners.push(cb); if (waiting) cb(); },
    applyUpdate: async () => { waiting?.postMessage('SKIP_WAITING'); },
  };
}
