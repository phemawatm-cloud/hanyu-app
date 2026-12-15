// Evidence for the P1 dry-run table: no network attempts were recorded while the P1 tests ran.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attempts } from '../support/guard.ts';

test('P1 ran under the permission model with no network attempts', () => {
  assert.equal(process.env.HANYU_MODE, 'dry-run');
  assert.ok((process as unknown as { permission?: unknown }).permission, 'run with: npm run test:p1');
  assert.deepEqual(attempts, []);
});
