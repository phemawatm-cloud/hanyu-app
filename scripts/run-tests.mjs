// Runs one phase's tests in dry-run: reads limited to the project, writes limited to a fresh temp dir,
// no child processes, and tests/support/guard.ts blocks the network.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const phase = process.argv[2] ?? 'p0';
const testDir = join(root, 'tests', phase);
const files = readdirSync(testDir).filter((f) => f.endsWith('.test.ts')).map((f) => join(testDir, f));
if (files.length === 0) {
  console.error(`no tests for phase ${phase}`);
  process.exit(1);
}
const sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'hanyu-dryrun-')));
// One entry file imports every test, so node:test runs them in this single guarded process.
const entry = join(sandbox, 'entry.mjs');
writeFileSync(entry, files.map((f) => `import ${JSON.stringify(pathToFileURL(f).href)};`).join('\n'));
const result = spawnSync(
  process.execPath,
  [
    '--permission',
    `--allow-fs-read=${root}`,
    `--allow-fs-read=${sandbox}`,
    `--allow-fs-write=${sandbox}`,
    '--import', pathToFileURL(join(root, 'tests/support/guard.ts')).href,
    entry,
  ],
  { cwd: root, stdio: 'inherit', env: { PATH: process.env.PATH, HANYU_MODE: 'dry-run', HANYU_SANDBOX: sandbox } },
);
rmSync(sandbox, { recursive: true, force: true });
process.exit(result.status ?? 1);
