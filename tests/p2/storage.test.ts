// DATA-002, DATA-003, DATA-007
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BackupFormatError, StorageError } from '../../src/core/errors.ts';
import { recordSkillResult } from '../../src/core/curriculum.ts';
import { createModeController } from '../../src/core/mode.ts';
import type { Progress } from '../../src/core/ports.ts';
import { backupGateway } from '../../src/data/storage/backup.ts';
import { memoryKv } from '../../src/data/storage/kv.ts';
import { progressKey, progressRepository, settingsRepository, SETTINGS_KEY } from '../../src/data/storage/progress.ts';
import { fileKv, sandboxDir } from '../support/filekv.ts';
import { emptyProgress, lessons } from '../support/lessons.ts';

const sample = (): Progress => {
  let p = emptyProgress();
  p = recordSkillResult(lessons, p, 'fx-01', 'listening', { correct: 4, total: 5 });
  p.reviews.push({ wordId: 'w002', level: 2, dueOn: '2030-01-03' });
  return p;
};

test('DATA-002: progress, review queue and settings survive closing and reopening (temporary folder)', async () => {
  const dir = sandboxDir('reopen');
  const first = fileKv(dir);
  await progressRepository(first).save('real', sample());
  await settingsRepository(first).save({ schemaVersion: 1, dryRunPromptAnswered: true });
  const reopened = fileKv(dir); // a new store object over the same folder
  assert.deepEqual(await progressRepository(reopened).load('real'), sample());
  assert.deepEqual(await settingsRepository(reopened).load(), { schemaVersion: 1, dryRunPromptAnswered: true });
});

test('DATA-002: an empty store gives empty progress and default settings', async () => {
  const kv = memoryKv();
  assert.deepEqual(await progressRepository(kv).load('real'), emptyProgress());
  assert.deepEqual(await settingsRepository(kv).load(), { schemaVersion: 1, dryRunPromptAnswered: false });
});

test('DATA-002: damaged or future-version data is reported as corrupt and invalid data is not saved', async () => {
  const kv = memoryKv();
  await kv.set(progressKey('real'), '{not json');
  await assert.rejects(progressRepository(kv).load('real'), (e: unknown) => e instanceof StorageError && e.code === 'corrupt');
  await kv.set(progressKey('real'), JSON.stringify({ ...emptyProgress(), schemaVersion: 2 }));
  await assert.rejects(progressRepository(kv).load('real'), (e: unknown) => e instanceof StorageError && e.code === 'corrupt');
  await assert.rejects(progressRepository(kv).save('real', { schemaVersion: 1, completedLessons: [], reviews: [{ wordId: 'a', level: 9 as 1, dueOn: 'x' }] }), /refusing/);
});

test('DATA-002: a full store reports "full" and keeps the old data', async () => {
  const kv = memoryKv({ capacityBytes: 400 });
  const repo = progressRepository(kv);
  await repo.save('real', emptyProgress());
  const big = { ...emptyProgress(), completedLessons: Array.from({ length: 200 }, (_, i) => `lesson-${i}`) };
  await assert.rejects(repo.save('real', big), (e: unknown) => e instanceof StorageError && e.code === 'full');
  assert.deepEqual(await repo.load('real'), emptyProgress());
});

test('DATA-007: dry-run and real data cannot write into each other (through the mode controller too)', async () => {
  const kv = memoryKv();
  const repo = progressRepository(kv);
  await repo.save('real', sample());
  const ctl = createModeController(repo);
  await ctl.save({ ...emptyProgress(), completedLessons: ['fx-01', 'fx-02'] }); // dry-run
  assert.deepEqual(await repo.load('real'), sample());
  assert.deepEqual((await repo.load('dry-run')).completedLessons, ['fx-01', 'fx-02']);
  assert.deepEqual((await kv.keys()).sort(), [progressKey('dry-run'), progressKey('real')].sort());
});

test('DATA-003: export then import into a fresh store gives identical data, with a summary', async () => {
  const src = memoryKv();
  await progressRepository(src).save('real', sample());
  await settingsRepository(src).save({ schemaVersion: 1, dryRunPromptAnswered: true });
  const file = await backupGateway(src, '0.1.0').export();
  const dst = memoryKv();
  const gw = backupGateway(dst);
  assert.deepEqual(gw.inspect(file), { formatVersion: 1, exportedWith: '0.1.0', completedLessons: 0, reviewItems: 1, lessonsWithResults: 1 });
  await gw.import(file);
  assert.deepEqual(await progressRepository(dst).load('real'), sample());
  assert.deepEqual(await settingsRepository(dst).load(), { schemaVersion: 1, dryRunPromptAnswered: true });
});

test('DATA-003: damaged files are refused and the existing data does not change', async () => {
  const kv = memoryKv();
  await progressRepository(kv).save('real', sample());
  const before = JSON.stringify([...(await kv.keys())].sort().map(async () => 0)) && JSON.stringify(await Promise.all((await kv.keys()).sort().map(async (k) => [k, await kv.get(k)])));
  const gw = backupGateway(kv);
  const good = await gw.export();
  const parsed = JSON.parse(good);
  const cases: [string, string, string][] = [
    ['not json', '{oops', 'not-json'],
    ['other json', JSON.stringify({ hello: 1 }), 'wrong-format'],
    ['future version', JSON.stringify({ ...parsed, formatVersion: 2 }), 'unsupported-version'],
    ['edited payload', JSON.stringify({ ...parsed, payload: parsed.payload.replace('"level":2', '"level":3') }), 'bad-checksum'],
  ];
  for (const [name, text, code] of cases) {
    assert.throws(() => gw.inspect(text), (e: unknown) => e instanceof BackupFormatError && e.code === code, name);
    await assert.rejects(gw.import(text), (e: unknown) => e instanceof BackupFormatError && e.code === code, name);
  }
  // A file with a valid checksum but bad content, and one that smuggles in extra (audio) data.
  const mk = (payload: string) => JSON.stringify({ ...parsed, payload, checksum: fnv(payload) });
  const fnv = (t: string) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  await assert.rejects(gw.import(mk(JSON.stringify({ progress: { nope: 1 }, settings: {} }))), (e: unknown) => e instanceof BackupFormatError && e.code === 'bad-data');
  await assert.rejects(gw.import(mk(JSON.stringify({ progress: sample(), settings: { schemaVersion: 1, dryRunPromptAnswered: false }, audio: 'AAAA' }))), (e: unknown) => e instanceof BackupFormatError);
  const after = JSON.stringify(await Promise.all((await kv.keys()).sort().map(async (k) => [k, await kv.get(k)])));
  assert.equal(after, before);
  assert.equal(await gw.rollback(), false);
});

test('DATA-003: import keeps a safety copy and rollback restores exactly the old data', async () => {
  const kv = memoryKv();
  const repo = progressRepository(kv);
  await repo.save('real', sample());
  await settingsRepository(kv).save({ schemaVersion: 1, dryRunPromptAnswered: true });
  const other = memoryKv();
  await progressRepository(other).save('real', { ...emptyProgress(), completedLessons: ['fx-01'] });
  const file = await backupGateway(other).export();
  const gw = backupGateway(kv);
  await gw.import(file);
  assert.deepEqual((await repo.load('real')).completedLessons, ['fx-01']);
  assert.equal(await gw.rollback(), true);
  assert.deepEqual(await repo.load('real'), sample());
  assert.deepEqual(await settingsRepository(kv).load(), { schemaVersion: 1, dryRunPromptAnswered: true });
  assert.equal(await gw.rollback(), false);
});

test('DATA-003: a backup of a fresh install rolls back to "nothing" (data that did not exist is removed again)', async () => {
  const kv = memoryKv();
  const other = memoryKv();
  await progressRepository(other).save('real', sample());
  const gw = backupGateway(kv);
  await gw.import(await backupGateway(other).export());
  assert.ok(await kv.get(progressKey('real')));
  await gw.rollback();
  assert.equal(await kv.get(progressKey('real')), undefined);
  assert.equal(await kv.get(SETTINGS_KEY), undefined);
});

test('the backup never contains dry-run data or audio fields', async () => {
  const kv = memoryKv();
  const repo = progressRepository(kv);
  await repo.save('dry-run', { ...emptyProgress(), completedLessons: ['dry-only'] });
  const file = await backupGateway(kv).export();
  assert.ok(!file.includes('dry-only'));
  assert.ok(!/audio|recording|wav/i.test(file));
});

test('DEC-063: the chosen mode is stored with the settings, bad values are refused, and a backup never carries or overrides it', async () => {
  const kv = memoryKv();
  const settings = settingsRepository(kv);
  await settings.save({ schemaVersion: 1, dryRunPromptAnswered: true, mode: 'real' });
  assert.equal((await settings.load()).mode, 'real');
  await assert.rejects(settings.save({ schemaVersion: 1, dryRunPromptAnswered: true, mode: 'prod' as 'real' }), /refusing/);
  const file = await backupGateway(kv).export();
  assert.ok(!file.includes('"mode"'));
  const other = memoryKv();
  await settingsRepository(other).save({ schemaVersion: 1, dryRunPromptAnswered: false, mode: 'dry-run' });
  await backupGateway(other).import(file);
  assert.equal((await settingsRepository(other).load()).mode, 'dry-run');
  assert.equal((await settingsRepository(other).load()).dryRunPromptAnswered, true);
  await backupGateway(other).rollback();
  assert.equal((await settingsRepository(other).load()).dryRunPromptAnswered, false);
});
