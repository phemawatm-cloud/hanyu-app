// P3: view models, exam plan, writing session, report text, shuffle, design tokens vs CSS, UI inventory coverage, UI isolation.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { recordSkillResult } from '../../src/core/curriculum.ts';
import { listeningQuestions } from '../../src/core/listening.ts';
import type { Progress } from '../../src/core/ports.ts';
import { buildExam, EXAM_SIZE } from '../../src/ui/exam.ts';
import { issueReportText } from '../../src/ui/report.ts';
import { shuffled } from '../../src/ui/shuffle.ts';
import { dark, light } from '../../src/ui/tokens.ts';
import { applyOutcomes, isFreshStart, mapData, progressData, reviewCards, skillsLeft, summaryData, todayData, wordIdByChar } from '../../src/ui/viewmodels.ts';
import { createWritingSession, toDataSpace } from '../../src/ui/writing-session.ts';
import { emptyProgress, lessons } from '../support/lessons.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const content = JSON.parse(read('content/hsk1.json'));

test('CORE-009 view models: a fresh learner sees the welcome state; progress shows up in today, map, summary and progress', () => {
  const fresh = todayData(lessons, emptyProgress(), '2030-01-01');
  assert.equal(isFreshStart(fresh), true);
  assert.equal(fresh.next?.id, lessons[0].id);
  let p: Progress = emptyProgress();
  p = recordSkillResult(lessons, p, lessons[0].id, 'listening', { correct: 4, total: 5 });
  p.reviews.push({ wordId: lessons[0].words[0].id, level: 1, dueOn: '2030-01-01' });
  const t = todayData(lessons, p, '2030-01-01');
  assert.equal(isFreshStart(t), false);
  assert.equal(t.dueCount, 1);
  assert.equal(mapData(lessons, p).lessons[0].skills.listening?.percent, 80);
  assert.equal(mapData(lessons, p).lessons[1].status, 'locked');
  assert.deepEqual(skillsLeft(p, lessons[0].id), ['speaking', 'reading', 'writing']);
  assert.equal(summaryData(lessons, p, lessons[0].id)?.completed, false);
  assert.equal(summaryData(lessons, p, 'nope'), undefined);
  assert.equal(progressData(lessons, p, '2030-01-01').skills.listening.percent, 80);
  assert.equal(reviewCards(lessons, p, '2030-01-01').length, 1);
  assert.equal(reviewCards(lessons, p, '2029-12-31').length, 0);
});

test('CORE-011 (UI): the exam plan is fixed, spread over the course, and has the planned sizes', () => {
  const plan = buildExam(content.lessons);
  assert.equal(plan.listening.length, EXAM_SIZE.listening);
  assert.equal(plan.speaking.length, EXAM_SIZE.speaking);
  assert.equal(plan.reading.length, EXAM_SIZE.reading);
  assert.ok(plan.writing.length > 0 && plan.writing.every((w) => [...w.hanzi].length === 1));
  assert.deepEqual(buildExam(content.lessons), plan);
  const lessonsTouched = new Set(plan.listening.map((w) => content.lessons.findIndex((l: any) => l.words.some((x: any) => x.id === w.id))));
  assert.ok(lessonsTouched.size >= 6, `only ${lessonsTouched.size} lessons covered`);
  assert.deepEqual(buildExam([]).listening, []);
});

test('options are shown in a seeded order so the right answer is not always first, and the order is stable', () => {
  const qs = listeningQuestions(content.lessons[0], 'meaning');
  let first = 0;
  for (const q of qs) {
    const a = shuffled(q.options, q.id + q.answerId);
    assert.deepEqual(a, shuffled(q.options, q.id + q.answerId));
    assert.deepEqual([...a].sort((x, y) => x.id.localeCompare(y.id)), [...q.options].sort((x, y) => x.id.localeCompare(y.id)));
    if (a[0].id === q.answerId) first++;
  }
  assert.ok(first < qs.length * 0.6, `answer first in ${first}/${qs.length}`);
});

test('CORE-007 (UI): drawing session converts screen points to stroke space, accepts the right strokes and rejects wrong ones', () => {
  const medians = JSON.parse(read('content/strokes/二.json')).medians as [number, number][][];
  const screen = (m: [number, number][]) => m.map(([x, y]) => [x, 900 - y] as [number, number]);
  assert.deepEqual(toDataSpace([[10, 100]]), [[10, 800]]);
  const s = createWritingSession(medians);
  const wrongDir = s.attempt(screen(medians[0]).reverse());
  assert.equal(wrongDir.ok, false);
  assert.equal(s.next, 0);
  assert.equal(s.attempt([[500, 500]]).reason, 'too-short');
  assert.equal(s.attempt(screen(medians[0])).ok, true);
  const last = s.attempt(screen(medians[1]));
  assert.equal(last.ok, true);
  assert.equal(last.done, true);
  assert.equal(s.mistakes, 2);
  assert.equal(s.attempt([[1, 1], [2, 2]]).done, true);
});

test('CORE-012: the issue report holds only app version, content version and lesson id', () => {
  const t = issueReportText('0.0.0-p3', '0.1.0', 'L03');
  assert.match(t, /เวอร์ชันแอป: 0\.0\.0-p3/);
  assert.match(t, /บทเรียน: L03/);
  assert.ok(!/progress|คะแนน|ชื่อ|อีเมล|@/.test(t.replace('จุดที่ผิด', '')));
  assert.ok(!issueReportText('1', '2').includes('บทเรียน:'));
});

test('UI-002: CSS variables equal the design tokens (light and dark)', () => {
  const css = read('src/ui/app.css');
  const [root, darkBlock] = [css.match(/:root \{([^}]*)\}/)![1], css.match(/@media \(prefers-color-scheme: dark\) \{\s*:root \{([^}]*)\}/)![1]];
  const pairs: [string, keyof typeof light][] = [['paper', 'paper'], ['card', 'card'], ['ink', 'ink'], ['soft', 'inkSoft'], ['accent', 'accent'], ['on-accent', 'onAccent'], ['good', 'good'], ['warn', 'warn'], ['line', 'line']];
  for (const [name, key] of pairs) {
    assert.match(root, new RegExp(`--${name}: ${light[key]}`, 'i'), `light ${name}`);
    assert.match(darkBlock, new RegExp(`--${name}: ${dark[key]}`, 'i'), `dark ${name}`);
  }
});

function files(dir: string, re: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name), re) : re.test(e.name) ? [join(dir, e.name)] : []));
}

test('UI-ALL-001: every screen and dialog in the UI inventory has a component and appears in the gallery', () => {
  const req = read('requirements.md');
  const codes = [...new Set([...req.matchAll(/^\| (UI-(?:SCR|DLG)-\d+) \|/gm)].map((m) => m[1]))];
  assert.equal(codes.length, 20);
  const gallery = read('src/ui/Gallery.svelte');
  for (const c of codes) assert.ok(gallery.includes(`'${c}'`), `${c} missing in gallery`);
  const app = read('src/ui/App.svelte');
  for (const f of files('src/ui/screens', /\.svelte$/)) {
    const name = f.split('/').pop()!;
    assert.ok(gallery.includes(name) && app.includes(name), `${name} not in gallery and app`);
  }
  for (const f of files('src/ui/dialogs', /\.svelte$/)) assert.ok(gallery.includes(f.split('/').pop()!), `${f} not in gallery`);
});

test('UI-ALL-001: every screen handles loading, empty and error views, and the gallery lists each state', () => {
  const gallery = read('src/ui/Gallery.svelte');
  for (const state of ['ปกติ', 'ว่าง', 'โหลด', 'ผิดพลาด', 'ไม่มีสิทธิ์', 'dry-run']) assert.ok(gallery.includes(state), state);
  for (const f of files('src/ui/screens', /\.svelte$/)) assert.match(read(f), /StateBox/, `${f} does not use StateBox`);
});

test('UI-003 / UI-004: the dry-run badge is in the header of every route and unreviewed content is tagged', () => {
  assert.match(read('src/ui/App.svelte'), /<header class="top">[\s\S]*<ModeBadge/);
  assert.match(read('src/ui/components/ModeBadge.svelte'), /dry-run/);
  for (const f of ['Lesson', 'Read', 'Speak', 'Review', 'Pinyin']) assert.match(read(`src/ui/screens/${f}.svelte`), /Unreviewed/, f);
});

test('GOV-002 / P3 guard: the ui never touches storage, network or the microphone directly', () => {
  const banned = /\b(fetch|XMLHttpRequest|WebSocket|indexedDB|localStorage|sessionStorage|getUserMedia|sendBeacon|caches)\b/;
  for (const f of files('src/ui', /\.(ts|svelte)$/)) {
    const code = read(f).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!banned.test(code), `${f} uses ${code.match(banned)?.[0]}`);
  }
  assert.match(read('index.html'), /Content-Security-Policy/);
});

test('SEC-001 / UI-004: the about screen tells about shared devices and unreviewed content', () => {
  const about = read('src/ui/screens/About.svelte');
  assert.match(about, /ไม่มีล็อกอิน/);
  assert.match(about, /ยังไม่ผ่านการตรวจ/);
  assert.match(about, /LICENCES|licences/);
});

test('DEC-062: answered words enter the review queue by the CORE-008 rules; only single-character words come from writing', () => {
  const today = '2030-01-01';
  const [a, b] = lessons[0].words;
  const q = applyOutcomes([], [{ wordId: a.id, correct: true }, { wordId: b.id, correct: false }], today);
  assert.deepEqual(q, [{ wordId: a.id, level: 2, dueOn: '2030-01-03' }, { wordId: b.id, level: 1, dueOn: '2030-01-02' }]);
  const again = applyOutcomes(q, [{ wordId: a.id, correct: false }], today);
  assert.deepEqual(again.find((r) => r.wordId === a.id), { wordId: a.id, level: 1, dueOn: '2030-01-02' });
  assert.deepEqual(applyOutcomes([], [], today), []);
  const l1 = content.lessons[0];
  const map = wordIdByChar(l1);
  assert.ok(Object.keys(map).length > 0 && Object.keys(map).every((c) => [...c].length === 1));
  assert.ok(l1.words.some((w: any) => [...w.hanzi].length > 1) ? !Object.keys(map).includes('多少') : true);
});

test('DEC-062 / DEC-063: the screens report per-word outcomes and the app persists the mode', () => {
  for (const f of ['Listen', 'Read', 'Speak', 'Write']) assert.match(read(`src/ui/screens/${f}.svelte`), /WordOutcome/, f);
  assert.match(read('src/ui/App.svelte'), /applyOutcomes/);
  assert.match(read('src/ui/App.svelte'), /mode: services\.mode\.mode/);
  assert.match(read('src/app/main.ts'), /initialMode: saved\.mode/);
});

test('UI-005: question order and answer positions are reshuffled for every attempt (not lesson order, not predictable)', async () => {
  const { randomSeed, shuffled } = await import('../../src/ui/shuffle.ts');
  const items = Array.from({ length: 10 }, (_, i) => i + 1);
  const seeds = new Set(Array.from({ length: 20 }, () => randomSeed()));
  assert.equal(seeds.size, 20, 'seeds must differ between attempts');
  const orders = new Set([...seeds].map((s) => shuffled(items, s).join(',')));
  assert.ok(orders.size >= 15, 'orders must vary between attempts');
  assert.ok(![...seeds].some((s) => shuffled(items, s).join(',') === items.join(',')), 'a shuffle returned the lesson order');
  for (const s of seeds) assert.deepEqual([...shuffled(items, s)].sort((a, b) => a - b), items, 'no question lost or repeated');
  assert.deepEqual(shuffled(items, 'same'), shuffled(items, 'same'), 'one attempt keeps one order');
  for (const f of ['Listen', 'Read', 'Speak']) {
    const src = readFileSync(`src/ui/screens/${f}.svelte`, 'utf8');
    assert.match(src, /randomSeed\(\)/, `${f} does not reseed`);
    assert.match(src, /shuffled\(/, `${f} does not shuffle questions`);
  }
  for (const f of ['Listen', 'Read']) assert.match(readFileSync(`src/ui/screens/${f}.svelte`, 'utf8'), /<Choices seed=\{`\$\{seed\}:/, `${f} options keep a fixed seed`);
});
