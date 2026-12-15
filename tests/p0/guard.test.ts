// TEST-001: the dry-run guard must reject real network and file access.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import dns from 'node:dns';
import { readFileSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { attempts, DryRunViolation } from '../support/guard.ts';

const denied = { code: 'ERR_ACCESS_DENIED' };

test('runs in dry-run mode under the permission model', () => {
  assert.equal(process.env.HANYU_MODE, 'dry-run');
  assert.ok((process as unknown as { permission?: unknown }).permission, 'run with: npm run test:p0');
});

test('network is blocked', () => {
  const before = attempts.length;
  assert.throws(() => fetch('https://example.com'), DryRunViolation);
  assert.throws(() => connect(80, '192.0.2.1'), DryRunViolation);
  assert.throws(() => dns.lookup('example.com', () => {}), DryRunViolation);
  assert.throws(() => new WebSocket('wss://example.com'), DryRunViolation);
  assert.equal(attempts.length, before + 4);
});

test('files outside the project cannot be read', () => {
  assert.throws(() => readFileSync(join(homedir(), 'real-data.json')), denied);
});

test('writes are only allowed in the sandbox', () => {
  writeFileSync(join(process.env.HANYU_SANDBOX!, 'ok.txt'), 'ok');
  assert.throws(() => writeFileSync(join(process.cwd(), 'should-not-exist.txt'), 'x'), denied);
  assert.throws(() => writeFileSync(join(homedir(), 'should-not-exist.txt'), 'x'), denied);
});

test('child processes are blocked', () => {
  assert.throws(() => execFileSync('echo'), denied);
});
