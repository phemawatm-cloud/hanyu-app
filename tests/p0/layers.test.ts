// GOV-002: core imports only core; data never imports ui; ui never imports data.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { test } from 'node:test';

const src = resolve('src');
const forbidden: Record<string, string[]> = { core: ['data', 'ui'], data: ['ui'], ui: ['data'] };

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    return e.isDirectory() ? sources(path) : /\.(ts|tsx|js|svelte|vue)$/.test(e.name) ? [path] : [];
  });
}

test('layer boundaries hold', () => {
  const violations: string[] = [];
  for (const [layer, banned] of Object.entries(forbidden)) {
    for (const file of sources(join(src, layer))) {
      for (const [, spec] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
        if (!spec.startsWith('.')) {
          if (layer === 'core') violations.push(`${relative(src, file)} imports package ${spec}`);
          continue;
        }
        const target = relative(src, resolve(dirname(file), spec)).split(/[\\/]/)[0];
        if (banned.includes(target)) violations.push(`${relative(src, file)} imports ${spec}`);
      }
    }
  }
  assert.deepEqual(violations, []);
});
