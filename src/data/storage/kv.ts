// Key-value storage behind the progress, settings and backup code. DEC-054: IndexedDB in the browser.
// Tests use the in-memory store or a store backed by a temporary folder; the browser store is exercised in P3–P4.
import { StorageError } from '../../core/errors.ts';

export interface KeyValueStore {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export function memoryKv(opts: { capacityBytes?: number } = {}): KeyValueStore {
  const m = new Map<string, string>();
  const size = () => [...m.entries()].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    get: async (k) => m.get(k),
    set: async (k, v) => {
      const next = size() - (m.has(k) ? k.length + m.get(k)!.length : 0) + k.length + v.length;
      if (opts.capacityBytes !== undefined && next > opts.capacityBytes) throw new StorageError('full');
      m.set(k, v);
    },
    delete: async (k) => void m.delete(k),
    keys: async () => [...m.keys()],
  };
}

/** Browser store. One object store, string values. QuotaExceededError becomes StorageError('full'). */
export function indexedDbKv(dbName = 'hanyu-app', storeName = 'kv', factory: IDBFactory | undefined = globalThis.indexedDB): KeyValueStore {
  if (!factory) throw new StorageError('unavailable', 'IndexedDB is not available');
  const open = () => new Promise<IDBDatabase>((resolve, reject) => {
    const req = factory.open(dbName, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(storeName);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new StorageError('unavailable', String(req.error)));
  });
  const run = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const db = await open();
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const req = f(tx.objectStore(storeName));
        tx.oncomplete = () => resolve(req.result);
        tx.onabort = tx.onerror = () => {
          const e = tx.error as { name?: string } | null;
          reject(e?.name === 'QuotaExceededError' ? new StorageError('full') : new StorageError('unavailable', String(tx.error)));
        };
      });
    } finally { db.close(); }
  };
  return {
    get: async (k) => (await run<unknown>('readonly', (s) => s.get(k))) as string | undefined,
    set: async (k, v) => void (await run('readwrite', (s) => s.put(v, k))),
    delete: async (k) => void (await run('readwrite', (s) => s.delete(k))),
    keys: async () => (await run<IDBValidKey[]>('readonly', (s) => s.getAllKeys())).map(String),
  };
}
