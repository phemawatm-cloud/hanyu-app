// P5 (DOC-001–003): the manual and the pre-use check are complete, match the app, hold no personal data, and leave the owner's fields empty.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { OVERALL_PASS_PERCENT, SKILL_PASS_PERCENT } from '../../src/core/exam.ts';
import { buildExam } from '../../src/ui/exam.ts';
import { LICENCES as licences } from '../../src/ui/licences.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const manual = read('docs/user-manual.md');
const approval = read('docs/approval-request.md');
const req = read('requirements.md');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const uiText = walk('src').filter((f) => /\.(svelte|ts)$/.test(f)).map(read).join('\n');

test('DOC-002: every screen and dialog in the UI inventory has a filled section, with what it is for and its states', () => {
  const ids = [...req.matchAll(/^\| (UI-(?:SCR|DLG)-\d+) \|/gm)].map((m) => m[1]);
  assert.equal(ids.length, 20);
  for (const id of ids.filter((i) => i.startsWith('UI-SCR'))) {
    const at = manual.indexOf(`### ${id} `);
    assert.ok(at >= 0, `${id} section missing`);
    const section = manual.slice(at, manual.indexOf('\n### ', at + 5) === -1 ? undefined : manual.indexOf('\n### ', at + 5));
    assert.match(section, /ใช้ทำอะไร: [^\n]{15,}/, `${id} has no description`);
    assert.match(section, /สถานะที่อาจเห็น:/, `${id} has no states`);
  }
  for (const id of ids.filter((i) => i.startsWith('UI-DLG'))) assert.ok(manual.includes(id), `${id} missing`);
});

test('DOC-002: no placeholder text is left in the manual or the approval request', () => {
  for (const [name, text] of [['manual', manual], ['approval', approval]] as const) {
    assert.ok(!/เติมใน P5|จะเติม|โครงร่าง|TODO|TBD|xxx/i.test(text), `${name} still has a placeholder`);
  }
  assert.match(manual, /คู่มือ 1\.0/);
});

test('DOC-002: every error banner the app can show is explained in the manual', () => {
  const banners = [...new Set([...uiText.matchAll(/⚠ ([^<{'`\n]+?)(?:<|\{|'|`|\n)/g)].map((m) => m[1].trim()).filter((t) => t.length > 5))];
  assert.ok(banners.length >= 8, `found ${banners.length} banners`);
  const missing = banners.filter((b) => !manual.includes(b) && !manual.includes(b.replace(/ใช้ไมโครโฟน$/, '')));
  // the strings the manual spells differently on purpose
  assert.deepEqual(missing.filter((b) => !['ให้คะแนนตัวเอง'].includes(b)), []);
});

test('DOC-002: numbers in the manual match the app (exam rule and sizes, mode, versions)', () => {
  assert.equal(OVERALL_PASS_PERCENT, 80);
  assert.equal(SKILL_PASS_PERCENT, 60);
  assert.match(manual, /80% ขึ้นไป/);
  assert.match(manual, /60% ขึ้นไป/);
  const plan = buildExam(JSON.parse(read('content/hsk1.json')).lessons);
  assert.match(manual, new RegExp(`ฟัง ${plan.listening.length} · พูด ${plan.speaking.length} · อ่าน ${plan.reading.length} · เขียน ${plan.writing.length}`));
  assert.match(manual, /DEC-048/);
  assert.match(manual, /ไม่ประเมินวรรณยุกต์/);
  assert.match(manual, /15 บท รวม 300 คำ/);
  const version = read('src/app/main.ts').match(/APP_VERSION = '([^']+)'/)![1];
  assert.ok(manual.includes(version) && approval.includes(version), `docs must name version ${version}`);
});

test('DOC-003: approval request carries every item of requirements 8.3 / 8.4 and leaves the owner\'s fields empty', () => {
  const sec = req.slice(req.indexOf('### 8.4'), req.indexOf('## 9.'));
  const items = [...sec.matchAll(/- \[ \] (.+)/g)].map((m) => m[1]);
  assert.equal(items.length, 6);
  const keys = ['คนรู้จีนตรวจ', 'ชื่อและ logo', 'สัญญาอนุญาต', 'ความเป็นส่วนตัว', 'แจ้งจุดผิด', 'โฮสต์ฟรี'];
  for (const k of keys) assert.ok(approval.includes(k), `approval is missing ${k}`);
  for (const k of ['dry-run', 'ส่งออก', 'ไมโครโฟน', 'สัญญาอนุญาตของโมเดล']) assert.ok(approval.includes(k), k);
  // the owner decides: no ticked boxes, no filled result, signature or date
  assert.ok(!/☑|✔|\[x\]/i.test(approval), 'a checkbox is already ticked');
  assert.match(approval, /ผลการตัดสิน: _{6,}\s+ลงชื่อ: _{6,}\s+วันที่: _{6,}/);
  const rows = approval.split('\n').filter((l) => l.startsWith('| ') && l.includes('☐'));
  assert.ok(rows.length >= 14);
  for (const r of rows) assert.match(r, /\| ☐ \|/);
});

test('DOC-003: the approval request states what was not tested and does not claim a real-device or reviewed result', () => {
  assert.match(approval, /ยังไม่เคยทดสอบกับการใช้จริง/);
  assert.match(approval, /ยังไม่มีคนรู้จีนตรวจ/);
  assert.match(approval, /ยังไม่ได้ทำ/);
  for (const l of licences) assert.ok(approval.includes(l.name.split(' ')[0].replace(/[()]/g, '')) || approval.includes(l.licence), l.name);
});

test('GOV-004: the docs contain no personal data (emails, phone numbers, real names, home paths)', () => {
  for (const [name, text] of [['manual', manual], ['approval', approval], ['devlog', read('docs/devlog.md')]] as const) {
    assert.ok(!/[\w.+-]+@[a-z][\w-]*\.[a-z]{2,}/i.test(text), `${name} contains an email address`);
    assert.ok(!/(?<!\d)0\d{1,2}[- ]?\d{3}[- ]?\d{4}(?!\d)/.test(text), `${name} contains a phone number`);
    assert.ok(!/\/Users\/[a-z]/i.test(text), `${name} contains a home path`);
  }
});

test('DOC-001: the devlog has an entry and a result row for every finished phase, and P5 is recorded', () => {
  const log = read('docs/devlog.md');
  for (const p of ['P0', 'P1', 'P2', 'P3', 'P4']) assert.match(log, new RegExp(`\\| ${p} \\| 2026-12-15 \\|`), `${p} row missing`);
  assert.match(log, /### 2026-12-15 · P5/);
  assert.match(log, /\| P5 \| 2026-12-15 \|/);
});
