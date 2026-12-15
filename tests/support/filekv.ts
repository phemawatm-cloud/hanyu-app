// A key-value store backed by a folder in the dry-run sandbox, so "close and reopen" can be tested for real.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { KeyValueStore } from '../../src/data/storage/kv.ts';

export function fileKv(dir: string): KeyValueStore {
  mkdirSync(dir, { recursive: true });
  const file = (k: string) => join(dir, encodeURIComponent(k));
  return {
    get: async (k) => { try { return readFileSync(file(k), 'utf8'); } catch { return undefined; } },
    set: async (k, v) => void writeFileSync(file(k), v),
    delete: async (k) => void rmSync(file(k), { force: true }),
    keys: async () => readdirSync(dir).map(decodeURIComponent),
  };
}
export const sandboxDir = (name: string) => join(process.env.HANYU_SANDBOX!, name);
