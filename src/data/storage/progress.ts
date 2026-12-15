// DATA-002 / DATA-007: progress and settings in a key-value store, with a separate namespace per mode.
import { StorageError } from '../../core/errors.ts';
import type { Mode, Progress, ProgressRepository, Settings, SettingsRepository } from '../../core/ports.ts';
import type { KeyValueStore } from './kv.ts';

export const progressKey = (mode: Mode) => `progress/${mode}/v1`;
export const SETTINGS_KEY = 'settings/v1';

const emptyProgress = (): Progress => ({ schemaVersion: 1, completedLessons: [], reviews: [] });
export const defaultSettings = (): Settings => ({ schemaVersion: 1, dryRunPromptAnswered: false });

export function isProgress(x: any): x is Progress {
  return !!x && x.schemaVersion === 1 && Array.isArray(x.completedLessons) && x.completedLessons.every((s: unknown) => typeof s === 'string')
    && Array.isArray(x.reviews) && x.reviews.every((r: any) => typeof r?.wordId === 'string' && [1, 2, 3, 4, 5].includes(r.level) && /^\d{4}-\d{2}-\d{2}$/.test(r.dueOn))
    && (x.skillResults === undefined || (typeof x.skillResults === 'object' && x.skillResults !== null
      && Object.values(x.skillResults).every((l: any) => Object.values(l).every((r: any) => Number.isInteger(r?.correct) && Number.isInteger(r?.total) && r.total > 0 && r.correct >= 0 && r.correct <= r.total))));
}
export const isSettings = (x: any): x is Settings => !!x && x.schemaVersion === 1 && typeof x.dryRunPromptAnswered === 'boolean'
  && (x.mode === undefined || x.mode === 'dry-run' || x.mode === 'real');

async function readJson<T>(kv: KeyValueStore, key: string, ok: (x: unknown) => x is T): Promise<T | undefined> {
  const text = await kv.get(key);
  if (text === undefined) return undefined;
  let v: unknown;
  try { v = JSON.parse(text); } catch { throw new StorageError('corrupt', key); }
  if (!ok(v)) throw new StorageError('corrupt', key);
  return v;
}

export function progressRepository(kv: KeyValueStore): ProgressRepository {
  return {
    async load(mode) { return (await readJson(kv, progressKey(mode), isProgress)) ?? emptyProgress(); },
    async save(mode, progress) {
      if (!isProgress(progress)) throw new StorageError('corrupt', 'refusing to save invalid progress');
      await kv.set(progressKey(mode), JSON.stringify(progress));
    },
  };
}

export function settingsRepository(kv: KeyValueStore): SettingsRepository {
  return {
    async load() { return (await readJson(kv, SETTINGS_KEY, isSettings)) ?? defaultSettings(); },
    async save(s) {
      if (!isSettings(s)) throw new StorageError('corrupt', 'refusing to save invalid settings');
      await kv.set(SETTINGS_KEY, JSON.stringify(s));
    },
  };
}
