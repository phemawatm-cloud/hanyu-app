// DATA-003: export, inspect, import (with a safety copy) and roll back. The file holds real-mode progress and settings only.
import { BackupFormatError } from '../../core/errors.ts';
import type { BackupGateway, BackupSummary, Progress, Settings } from '../../core/ports.ts';
import type { KeyValueStore } from './kv.ts';
import { defaultSettings, isProgress, isSettings, progressKey, SETTINGS_KEY } from './progress.ts';

const FORMAT = 'hanyu-backup';
const SAFETY_KEY = 'backup/before-import/v1';

// FNV-1a over the payload text: catches a damaged or hand-edited file, it is not a security measure.
function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

interface Payload { progress: Progress; settings: Settings }
const summarize = (p: Payload, app: string): BackupSummary => ({
  formatVersion: 1, exportedWith: app, completedLessons: p.progress.completedLessons.length,
  reviewItems: p.progress.reviews.length, lessonsWithResults: Object.keys(p.progress.skillResults ?? {}).length,
});

export function backupGateway(kv: KeyValueStore, appVersion = '0.0.0'): BackupGateway {
  const parse = (text: string): { payload: Payload; app: string } => {
    let file: any;
    try { file = JSON.parse(text); } catch { throw new BackupFormatError('not-json'); }
    if (!file || file.format !== FORMAT || typeof file.payload !== 'string') throw new BackupFormatError('wrong-format');
    if (file.formatVersion !== 1) throw new BackupFormatError('unsupported-version', String(file.formatVersion));
    if (checksum(file.payload) !== file.checksum) throw new BackupFormatError('bad-checksum');
    let payload: any;
    try { payload = JSON.parse(file.payload); } catch { throw new BackupFormatError('bad-data'); }
    if (JSON.stringify(Object.keys(payload ?? {}).sort()) !== '["progress","settings"]') throw new BackupFormatError(/audio|recording|voice/i.test(file.payload) ? 'has-audio' : 'bad-data');
    if (!isProgress(payload.progress) || !isSettings(payload.settings)) throw new BackupFormatError('bad-data');
    return { payload, app: String(file.app ?? '') };
  };
  const current = async (): Promise<{ progress?: string; settings?: string }> => ({
    progress: await kv.get(progressKey('real')), settings: await kv.get(SETTINGS_KEY),
  });
  return {
    async export() {
      const progress: Progress = JSON.parse((await kv.get(progressKey('real'))) ?? JSON.stringify({ schemaVersion: 1, completedLessons: [], reviews: [] }));
      const settings: Settings = JSON.parse((await kv.get(SETTINGS_KEY)) ?? JSON.stringify(defaultSettings()));
      const { mode: _device, ...portable } = settings; // the chosen mode belongs to this device, not to the backup
      const payload = JSON.stringify({ progress, settings: portable });
      return JSON.stringify({ format: FORMAT, formatVersion: 1, app: appVersion, checksum: checksum(payload), payload });
    },
    inspect(text) { const { payload, app } = parse(text); return summarize(payload, app); },
    async import(text) {
      const { payload, app } = parse(text); // throws before anything is touched
      await kv.set(SAFETY_KEY, JSON.stringify(await current()));
      await kv.set(progressKey('real'), JSON.stringify(payload.progress));
      const keep = JSON.parse((await kv.get(SETTINGS_KEY)) ?? '{}').mode as Settings['mode'];
      await kv.set(SETTINGS_KEY, JSON.stringify(keep ? { ...payload.settings, mode: keep } : payload.settings));
      return summarize(payload, app);
    },
    async rollback() {
      const saved = await kv.get(SAFETY_KEY);
      if (saved === undefined) return false;
      const before = JSON.parse(saved) as { progress?: string; settings?: string };
      for (const [key, v] of [[progressKey('real'), before.progress], [SETTINGS_KEY, before.settings]] as const) {
        if (v === undefined) await kv.delete(key); else await kv.set(key, v);
      }
      await kv.delete(SAFETY_KEY);
      return true;
    },
  };
}
