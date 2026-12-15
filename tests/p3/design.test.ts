// UI-002 (contrast), UI-LOGO-001 (logo files)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contrast, dark, light } from '../../src/ui/tokens.ts';

const textPairs = (p: typeof light) => [
  ['ink on paper', p.ink, p.paper], ['ink on card', p.ink, p.card], ['soft ink on paper', p.inkSoft, p.paper], ['soft ink on card', p.inkSoft, p.card],
  ['accent text on paper', p.accent, p.paper], ['accent text on card', p.accent, p.card], ['label on accent button', p.onAccent, p.accent],
  ['good on paper', p.good, p.paper], ['good on card', p.good, p.card], ['warn on paper', p.warn, p.paper], ['warn on card', p.warn, p.card],
] as const;

for (const [name, p] of [['light', light], ['dark', dark]] as const) {
  test(`UI-002: every ${name} text colour pair reaches contrast 4.5:1 (WCAG AA)`, () => {
    for (const [what, fg, bg] of textPairs(p)) assert.ok(contrast(fg, bg) >= 4.5, `${name}: ${what} = ${contrast(fg, bg).toFixed(2)}`);
  });
  test(`UI-002: ${name} borders and focus rings reach 3:1 against the page`, () => {
    assert.ok(contrast(p.line, p.paper) >= 3, `line ${contrast(p.line, p.paper).toFixed(2)}`);
    assert.ok(contrast(p.accent, p.paper) >= 3);
  });
}

test('UI-LOGO-001: every logo variant is a valid, self-contained SVG with a title and no external references', () => {
  for (const f of ['logo-color', 'logo-mono', 'logo-dark', 'logo-icon-maskable']) {
    const s = readFileSync(`src/ui/assets/${f}.svg`, 'utf8');
    assert.match(s, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100"/);
    assert.match(s, /<title>พู่กันจีน<\/title>/);
    assert.ok(!/href=|<image|<script|<style|url\(|font-family/i.test(s), `${f} has external or font dependencies`);
    assert.ok(s.length < 12000, `${f} is ${s.length} bytes`);
  }
  assert.ok(!/rx=/.test(readFileSync('src/ui/assets/logo-icon-maskable.svg', 'utf8').split('<g')[0].replace(/<title>.*<\/title>/, '')), 'maskable icon must be full-bleed');
  assert.ok(!/fill="#FAF6EE"/.test(readFileSync('src/ui/assets/logo-mono.svg', 'utf8').split('<g')[0]), 'mono has no background');
});
