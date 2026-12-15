// SEC-003: no real passwords, keys or tokens in the project.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const patterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /(password|passwd|secret|token|api[_-]?key)\s*[:=]\s*['"][^'"<>\s]{8,}['"]/i,
  /[a-z]+:\/\/[^/\s:]+:[^/\s@]+@/i,
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (['node_modules', '.git', 'dist', '.venv-p0', '.p0-eval', 'models'].includes(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

test('no secrets in project files', () => {
  const hits = walk('.')
    .filter((f) => !f.endsWith('.wav'))
    .filter((f) => patterns.some((p) => p.test(readFileSync(f, 'utf8'))));
  assert.deepEqual(hits, []);
});

test('the scanner detects a planted fake secret', () => {
  const planted = ['pass', 'word = "', 'not-a-real-value', '"'].join('');
  assert.ok(patterns.some((p) => p.test(planted)));
});
