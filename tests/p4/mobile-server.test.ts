// Mobile run (P4): the static handler used by `npm run serve:mobile` serves only files inside dist/ and answers range requests.
import assert from 'node:assert/strict';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { sandboxDir } from '../support/filekv.ts';
// @ts-expect-error plain .mjs script without types
import { resolveFile, MIME } from '../../scripts/static-server.mjs';

mkdirSync(join(sandboxDir('static'), 'content'), { recursive: true });
const root = realpathSync(sandboxDir('static'));
writeFileSync(join(root, 'index.html'), '<p>x</p>');
writeFileSync(join(root, 'content', 'a.wav'), 'abc');

test('static handler resolves files and the index, nothing else', () => {
  assert.equal(resolveFile(root, '/'), join(root, 'index.html'));
  assert.equal(resolveFile(root, '/content/a.wav?x=1'), join(root, 'content', 'a.wav'));
  assert.equal(resolveFile(root, '/missing.js'), undefined);
  assert.equal(resolveFile(root, '/content'), undefined, 'a folder is not a file');
});

test('static handler refuses paths that climb out of the root', () => {
  for (const bad of ['/../etc/passwd', '/%2e%2e/etc/passwd', '/content/../../x', '/..%2f..%2fx', '/a%00.html', '/%']) assert.equal(resolveFile(root, bad), undefined, bad);
});

test('static handler knows the types a PWA needs', () => {
  assert.equal(MIME['.webmanifest'], 'application/manifest+json');
  assert.equal(MIME['.wav'], 'audio/wav');
  assert.match(MIME['.js'], /javascript/);
});
