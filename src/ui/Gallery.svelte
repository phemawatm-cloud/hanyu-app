<script lang="ts">
  // Every screen and dialog in every state with synthetic data. Open with #/gallery. (UI-ALL-001)
  import { setContext } from 'svelte';
  import ModeBadge from './components/ModeBadge.svelte';
  import Today from './screens/Today.svelte'; import LessonMap from './screens/LessonMap.svelte'; import Pinyin from './screens/Pinyin.svelte';
  import LessonScreen from './screens/Lesson.svelte'; import Listen from './screens/Listen.svelte'; import Speak from './screens/Speak.svelte';
  import Read from './screens/Read.svelte'; import Write from './screens/Write.svelte'; import Review from './screens/Review.svelte';
  import Summary from './screens/Summary.svelte'; import ProgressScreen from './screens/ProgressScreen.svelte'; import Settings from './screens/Settings.svelte';
  import About from './screens/About.svelte'; import Exam from './screens/Exam.svelte';
  import ImportConfirm from './dialogs/ImportConfirm.svelte'; import RollbackImport from './dialogs/RollbackImport.svelte'; import MicPermission from './dialogs/MicPermission.svelte';
  import DryRunToggle from './dialogs/DryRunToggle.svelte'; import ModelDownload from './dialogs/ModelDownload.svelte'; import NewVersion from './dialogs/NewVersion.svelte';
  import { LICENCES } from './licences.ts';
  import { CARDS, EXAM, LESSON, LISTEN, READ, SUMMARY_SKILLS, WORDS } from './gallery-data.ts';
  import type { SpeakingOutcome } from '../core/speaking.ts';
  setContext('dialog-inline', true);

  type State = 'ปกติ' | 'ว่าง' | 'โหลด' | 'ผิดพลาด' | 'ไม่มีสิทธิ์' | 'dry-run';
  const none = async () => {}; const noop = () => {};
  const err = { kind: 'error', messageTh: 'โหลดข้อมูลไม่สำเร็จ (ตัวอย่าง)' } as const;
  const judged: SpeakingOutcome = { kind: 'judged', correct: true, heard: '一', noteTh: '' };
  const strokesStub = async () => ({ strokes: [], medians: [] });
  // [code, name, states]: each state is a label with the props for the screen.
  const screens: [string, string, any, Record<string, any>][] = [
    ['UI-SCR-01', 'วันนี้', Today, { 'ปกติ': { view: { kind: 'ready', data: { next: { id: 'G02', title: 'ทักทาย (ตัวอย่าง)' }, dueCount: 6, completed: 1, total: 15 } } }, 'ว่าง': { view: { kind: 'empty' } }, 'โหลด': { view: { kind: 'loading' } }, 'ผิดพลาด': { view: err } }],
    ['UI-SCR-02', 'แผนที่บทเรียน', LessonMap, { 'ปกติ': { view: { kind: 'ready', data: { lessons: CARDS } } }, 'ว่าง': { view: { kind: 'empty' } }, 'โหลด': { view: { kind: 'loading' } }, 'ผิดพลาด': { view: err } }],
    ['UI-SCR-03', 'พินอินและวรรณยุกต์', Pinyin, { 'ปกติ': { view: { kind: 'ready', data: { examples: [{ tone: 1, words: [WORDS[0]] }, { tone: 4, words: [WORDS[3]] }] } }, play: none }, 'ว่าง': { view: { kind: 'empty' }, play: none }, 'โหลด': { view: { kind: 'loading' }, play: none }, 'ผิดพลาด': { view: err, play: none } }],
    ['UI-SCR-04', 'บทเรียน', LessonScreen, { 'ปกติ': { view: { kind: 'ready', data: { lesson: LESSON, status: 'open', contentVersion: '0.1.0' } }, play: none, onreport: noop }, 'ว่าง': { view: { kind: 'empty' }, play: none }, 'โหลด': { view: { kind: 'loading' }, play: none }, 'ผิดพลาด': { view: err, play: none } }],
    ['UI-SCR-05', 'ฟัง', Listen, { 'ปกติ': { view: { kind: 'ready', data: LISTEN }, play: none, onfinish: noop }, 'ว่าง': { view: { kind: 'empty' }, play: none, onfinish: noop }, 'โหลด': { view: { kind: 'loading' }, play: none, onfinish: noop }, 'ผิดพลาด': { view: err, play: none, onfinish: noop } }],
    ['UI-SCR-06', 'พูด', Speak, { 'ปกติ': { view: { kind: 'ready', data: { words: WORDS, mic: 'ready' } } }, 'ว่าง': { view: { kind: 'empty' } }, 'โหลด': { view: { kind: 'loading' } }, 'ผิดพลาด': { view: err }, 'ไม่มีสิทธิ์': { view: { kind: 'ready', data: { words: WORDS, mic: 'denied' } } } }],
    ['UI-SCR-07', 'อ่าน', Read, { 'ปกติ': { view: { kind: 'ready', data: READ }, onfinish: noop }, 'ว่าง': { view: { kind: 'empty' }, onfinish: noop }, 'โหลด': { view: { kind: 'loading' }, onfinish: noop }, 'ผิดพลาด': { view: err, onfinish: noop } }],
    ['UI-SCR-08', 'เขียน', Write, { 'ปกติ': { view: { kind: 'ready', data: { chars: ['一'] } }, load: strokesStub, onfinish: noop }, 'ว่าง': { view: { kind: 'empty' }, load: strokesStub, onfinish: noop }, 'โหลด': { view: { kind: 'loading' }, load: strokesStub, onfinish: noop }, 'ผิดพลาด': { view: err, load: strokesStub, onfinish: noop } }],
    ['UI-SCR-09', 'ทบทวนคำ', Review, { 'ปกติ': { view: { kind: 'ready', data: { cards: [{ wordId: 'w001', hanzi: '一', pinyin: 'yī', thai: 'หนึ่ง', reviewed: false }] } }, play: none, onanswer: noop }, 'ว่าง': { view: { kind: 'empty' }, play: none, onanswer: noop }, 'โหลด': { view: { kind: 'loading' }, play: none, onanswer: noop }, 'ผิดพลาด': { view: err, play: none, onanswer: noop } }],
    ['UI-SCR-10', 'สรุปบท', Summary, { 'ปกติ': { view: { kind: 'ready', data: { lessonId: 'G01', title: 'ตัวเลข (ตัวอย่าง)', skills: SUMMARY_SKILLS, completed: false, nextLessonId: 'G02' } } }, 'ว่าง': { view: { kind: 'empty' } }, 'โหลด': { view: { kind: 'loading' } }, 'ผิดพลาด': { view: err } }],
    ['UI-SCR-11', 'ความก้าวหน้า', ProgressScreen, { 'ปกติ': { view: { kind: 'ready', data: { completed: 3, total: 15, dueCount: 4, skills: { listening: { correct: 8, total: 10, percent: 80 }, speaking: { correct: 3, total: 5, percent: 60 }, reading: { correct: 0, total: 0, percent: undefined }, writing: { correct: 0, total: 0, percent: undefined } } } } }, 'ว่าง': { view: { kind: 'empty' } }, 'โหลด': { view: { kind: 'loading' } }, 'ผิดพลาด': { view: err } }],
    ['UI-SCR-12', 'ตั้งค่าและส่งออก/นำเข้า', Settings, { 'ปกติ': { view: { kind: 'ready', data: { dryRun: true, canRollback: true } }, onToggleDryRun: noop, onExport: noop, onImportText: noop, onRollback: noop }, 'ว่าง': { view: { kind: 'empty' }, onToggleDryRun: noop, onExport: noop, onImportText: noop, onRollback: noop }, 'โหลด': { view: { kind: 'loading' }, onToggleDryRun: noop, onExport: noop, onImportText: noop, onRollback: noop }, 'ผิดพลาด': { view: err, message: { kind: 'error', text: 'ส่งออกไม่สำเร็จ (ตัวอย่าง)' }, onToggleDryRun: noop, onExport: noop, onImportText: noop, onRollback: noop } }],
    ['UI-SCR-13', 'เกี่ยวกับ', About, { 'ปกติ': { view: { kind: 'ready', data: { appVersion: '0.0.0-p3', contentVersion: '0.1.0' } }, licences: LICENCES, onreport: noop }, 'ว่าง': { view: { kind: 'empty' }, licences: LICENCES, onreport: noop }, 'โหลด': { view: { kind: 'loading' }, licences: LICENCES, onreport: noop }, 'ผิดพลาด': { view: err, licences: LICENCES, onreport: noop } }],
    ['UI-SCR-14', 'สอบรวมท้ายหลักสูตร', Exam, { 'ปกติ': { view: { kind: 'ready', data: EXAM }, play: none, attempt: async () => judged, onrequestmic: noop, loadStrokes: strokesStub }, 'ว่าง': { view: { kind: 'empty' }, play: none, attempt: async () => judged, onrequestmic: noop, loadStrokes: strokesStub }, 'โหลด': { view: { kind: 'loading' }, play: none, attempt: async () => judged, onrequestmic: noop, loadStrokes: strokesStub }, 'ผิดพลาด': { view: err, play: none, attempt: async () => judged, onrequestmic: noop, loadStrokes: strokesStub }, 'ไม่มีสิทธิ์': { view: { kind: 'ready', data: { ...EXAM, speak: { words: WORDS, mic: 'denied' } } }, play: none, attempt: async () => judged, onrequestmic: noop, loadStrokes: strokesStub } }],
  ];
  // Screens that take a play/attempt prop get the stubs; Speak needs more than the table above holds.
  const speakExtra = { play: none, attempt: async () => judged, onrequestmic: noop, onfinish: noop };
  const dialogs: [string, string, any, Record<string, any>][] = [
    ['UI-DLG-1', 'ยืนยันนำเข้าและสรุปไฟล์', ImportConfirm, { 'ปกติ': { summary: { formatVersion: 1, exportedWith: '0.0.0-p3', completedLessons: 3, reviewItems: 12, lessonsWithResults: 4 }, onconfirm: noop, oncancel: noop }, 'โหลด': { summary: { formatVersion: 1, exportedWith: '0.0.0-p3', completedLessons: 3, reviewItems: 12, lessonsWithResults: 4 }, state: 'busy', onconfirm: noop, oncancel: noop }, 'ผิดพลาด': { state: 'error', onconfirm: noop, oncancel: noop } }],
    ['UI-DLG-2', 'ย้อนกลับการนำเข้า', RollbackImport, { 'ปกติ': { onconfirm: noop, oncancel: noop }, 'โหลด': { state: 'busy', onconfirm: noop, oncancel: noop }, 'ผิดพลาด': { state: 'error', onconfirm: noop, oncancel: noop }, 'เสร็จ': { state: 'done', onconfirm: noop, oncancel: noop } }],
    ['UI-DLG-3', 'ขอสิทธิ์ไมโครโฟน', MicPermission, { 'ปกติ': { onallow: noop, oncancel: noop }, 'ผิดพลาด': { state: 'none', onallow: noop, oncancel: noop }, 'ไม่มีสิทธิ์': { state: 'denied', onallow: noop, oncancel: noop } }],
    ['UI-DLG-4', 'ยืนยันปิด/เปิด dry-run', DryRunToggle, { 'ถามครั้งแรก': { kind: 'first-lesson', onconfirm: noop, oncancel: noop }, 'เลิก': { kind: 'leave', onconfirm: noop, oncancel: noop }, 'เปิดกลับ': { kind: 'enter', onconfirm: noop, oncancel: noop } }],
    ['UI-DLG-5', 'แจ้งเตรียมโมเดลครั้งแรก', ModelDownload, { 'ปกติ': { onconfirm: noop, oncancel: noop }, 'โหลด': { state: 'busy', onconfirm: noop, oncancel: noop }, 'ผิดพลาด': { state: 'error', onconfirm: noop, oncancel: noop } }],
    ['UI-DLG-6', 'แจ้งมีเวอร์ชันใหม่', NewVersion, { 'ปกติ': { onconfirm: noop, oncancel: noop }, 'โหลด': { state: 'busy', onconfirm: noop, oncancel: noop }, 'ผิดพลาด': { state: 'error', onconfirm: noop, oncancel: noop } }],
  ];
  const withExtras = (code: string, p: Record<string, any>) => (code === 'UI-SCR-06' ? { ...speakExtra, ...p } : p);
</script>
<div class="shell">
  <h1>แกลเลอรีหน้าจอและสถานะ (ข้อมูลสังเคราะห์)</h1>
  <p class="soft">ใช้ตรวจ UI-ALL-001: ทุกหน้าจอทุกสถานะ และแถว "dry-run" แสดงป้ายโหมดทดลองที่ต้องเห็นทุกหน้า</p>
  {#each screens as [code, name, C, states]}
    <h2 id={code}>{code} {name}</h2>
    {#each [...Object.entries(states), ['dry-run', states['ปกติ']]] as [label, props]}
      <div class="frame" data-screen={code} data-state={label}>
        <p class="label">{code} · {name} · สถานะ: {label}</p>
        {#if label === 'dry-run'}<div style="margin-bottom:8px"><ModeBadge dryRun={true} /></div>{/if}
        <C {...withExtras(code, props)} />
      </div>
    {/each}
  {/each}
  <h1>กล่องโต้ตอบ</h1>
  {#each dialogs as [code, name, C, states]}
    <h2 id={code}>{code} {name}</h2>
    {#each Object.entries(states) as [label, props]}
      <div class="frame" data-screen={code} data-state={label}><p class="label">{code} · {name} · สถานะ: {label}</p><C {...props} /></div>
    {/each}
  {/each}
</div>
