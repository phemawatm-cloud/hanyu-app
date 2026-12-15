<script lang="ts">
  import { onMount } from 'svelte';
  import logoUrl from './assets/logo-color.svg';
  import { lessonStatuses, recordSkillResult } from '../core/curriculum.ts';
  import { BackupFormatError } from '../core/errors.ts';
  import { listeningQuestion, listeningQuestions } from '../core/listening.ts';
  import type { BackupSummary, Lesson, Progress, Skill, SkillResult, Word } from '../core/ports.ts';
  import { readingExercise } from '../core/reading.ts';
  import { applyAnswer } from '../core/review.ts';
  import { attemptSpeaking, type MicState, type SpeakingOutcome } from '../core/speaking.ts';
  import type { Services } from './services.ts';
  import { issueReportText } from './report.ts';
  import { buildExam } from './exam.ts';
  import { applyOutcomes, isFreshStart, mapData, progressData, reviewCards, summaryData, todayData, wordIdByChar } from './viewmodels.ts';
  import { LICENCES } from './licences.ts';
  import type { ExamParts, Load, ListenData, ReadData, SpeakData, WordOutcome, WriteData } from './types.ts';
  import ModeBadge from './components/ModeBadge.svelte';
  import Today from './screens/Today.svelte'; import LessonMap from './screens/LessonMap.svelte'; import Pinyin from './screens/Pinyin.svelte';
  import LessonScreen from './screens/Lesson.svelte'; import Listen from './screens/Listen.svelte'; import Speak from './screens/Speak.svelte';
  import Read from './screens/Read.svelte'; import Write from './screens/Write.svelte'; import Review from './screens/Review.svelte';
  import Summary from './screens/Summary.svelte'; import ProgressScreen from './screens/ProgressScreen.svelte'; import Settings from './screens/Settings.svelte';
  import About from './screens/About.svelte'; import Exam from './screens/Exam.svelte'; import Gallery from './Gallery.svelte';
  import ImportConfirm from './dialogs/ImportConfirm.svelte'; import RollbackImport from './dialogs/RollbackImport.svelte'; import MicPermission from './dialogs/MicPermission.svelte';
  import DryRunToggle from './dialogs/DryRunToggle.svelte'; import ModelDownload from './dialogs/ModelDownload.svelte'; import NewVersion from './dialogs/NewVersion.svelte';

  let { services }: { services: Services } = $props();

  let hash = $state(location.hash || '#/today');
  // raw: these are replaced as a whole and passed to structuredClone in core, which cannot clone a reactive proxy
  let lessons = $state.raw<Lesson[]>(); let progress = $state.raw<Progress>(); let loadError = $state(false);
  // svelte-ignore state_referenced_locally
  let dryRun = $state(services.mode.mode === 'dry-run');
  let mic = $state<MicState>('denied'); let saved = $state(false); let reported = $state(false); let banner = $state('');
  let settingsMsg = $state<{ kind: 'ok' | 'error'; text: string }>(); let canRollback = $state(false);

  type Dlg = { k: 'none' } | { k: 'dryrun'; kind: 'first-lesson' | 'leave' | 'enter' } | { k: 'mic'; state: 'ask' | 'denied' | 'none' } | { k: 'model'; state: 'ask' | 'busy' | 'error' }
    | { k: 'import'; text: string; summary?: BackupSummary; state: 'ready' | 'busy' | 'error'; errorTh?: string } | { k: 'rollback'; state: 'ready' | 'busy' | 'error' | 'done' } | { k: 'version'; state: 'ask' | 'busy' | 'error' };
  let dlg = $state<Dlg>({ k: 'none' });
  let modelWaiter: ((ok: boolean) => void) | undefined;

  const parts = $derived(hash.replace(/^#\/?/, '').split('/'));
  const route = $derived(parts[0] || 'today'); const arg = $derived(parts[1] ?? '');
  const lesson = $derived(lessons?.find((l) => l.id === arg));
  const loading = $derived(!lessons || !progress);
  const base: Load<never> | undefined = $derived(loadError ? { kind: 'error', messageTh: 'โหลดข้อมูลไม่สำเร็จ ลองอีกครั้ง' } : loading ? { kind: 'loading' } : undefined);

  async function reload() {
    try { loadError = false; [lessons, progress] = await Promise.all([services.loadLessons(), services.loadProgress()]); }
    catch { loadError = true; }
  }
  onMount(() => {
    void reload();
    services.onUpdateAvailable(() => { if (dlg.k === 'none') dlg = { k: 'version', state: 'ask' }; });
    const on = () => { hash = location.hash || '#/today'; saved = false; reported = false; };
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on);
  });
  $effect(() => { // first lesson in dry-run asks once whether to leave it (CORE-010)
    if (route === 'lesson' && lesson && dlg.k === 'none' && services.mode.shouldAskToLeaveDryRun()) dlg = { k: 'dryrun', kind: 'first-lesson' };
  });
  $effect(() => { if (route === 'speak' || route === 'exam') void services.micState().then((m) => (mic = m)); });

  const ready = <T,>(f: () => T | undefined): Load<T> => base ?? (() => { const d = f(); return d === undefined ? { kind: 'empty' } : { kind: 'ready', data: d }; })();
  const fail = (e: unknown) => { console.error(e); banner = e instanceof Error && e.name === 'StorageError' ? 'เก็บข้อมูลไม่ได้ (พื้นที่เต็มหรือเบราว์เซอร์ไม่อนุญาต)' : 'บันทึกไม่สำเร็จ ลองอีกครั้ง'; };

  const todayView = $derived<Load<ReturnType<typeof todayData>>>(ready(() => { const d = todayData(lessons!, progress!, services.today()); return isFreshStart(d) ? undefined : d; }));
  const mapView = $derived(ready(() => mapData(lessons!, progress!)));
  const progView = $derived(ready(() => { const d = progressData(lessons!, progress!, services.today()); return d.completed === 0 && Object.values(d.skills).every((s) => s.total === 0) ? undefined : d; }));
  const sumView = $derived(ready(() => summaryData(lessons!, progress!, arg)));
  const reviewView = $derived(ready(() => { const c = reviewCards(lessons!, progress!, services.today()); return c.length ? { cards: c } : undefined; }));
  const lessonView = $derived(ready(() => lesson && { lesson, status: lessonStatuses(lessons!, progress!)[lesson.id], contentVersion: services.contentVersion }));
  const pinyinView = $derived(ready(() => {
    const l1 = lessons!.find((l) => l.id === 'L01'); if (!l1) return undefined;
    const tone = (w: Word) => { const m = w.pinyin.normalize('NFC').match(/[āēīōūǖ]|[áéíóúǘ]|[ǎěǐǒǔǚ]|[àèìòùǜ]/); return !m ? 5 : 'āēīōūǖ'.includes(m[0]) ? 1 : 'áéíóúǘ'.includes(m[0]) ? 2 : 'ǎěǐǒǔǚ'.includes(m[0]) ? 3 : 4; };
    const ex = [1, 2, 3, 4, 5].map((t) => ({ tone: t, words: l1.words.filter((w) => tone(w) === t).slice(0, 3) })).filter((g) => g.words.length);
    return ex.length ? { examples: ex } : undefined;
  }));
  const listenView = $derived(ready<ListenData>(() => lesson && { sets: ([['word', 'เลือกคำ'], ['meaning', 'เลือกความหมาย'], ['tone', 'เลือกวรรณยุกต์']] as const).map(([kind, labelTh]) => ({ kind, labelTh, questions: listeningQuestions(lesson, kind).slice(0, 10) })) }));
  const readView = $derived(ready<ReadData>(() => lesson && { items: readingExercise(lesson).slice(0, 10), words: Object.fromEntries(lesson.words.map((w) => [w.id, w])) }));
  const speakView = $derived(ready<SpeakData>(() => lesson && { words: lesson.words.slice(0, 5), mic }));
  const writeView = $derived(ready<WriteData>(() => lesson && { chars: [...new Set(lesson.words.flatMap((w) => [...w.hanzi]))].slice(0, 8), wordIdByChar: wordIdByChar(lesson) }));
  const examView = $derived(ready<ExamParts>(() => {
    const plan = buildExam(lessons!); const lessonOf = (w: Word) => lessons!.find((l) => l.words.some((x) => x.id === w.id))!;
    const all = new Map(lessons!.flatMap((l) => l.words).map((w) => [w.id, w]));
    const items = plan.reading.map((w) => readingExercise(lessonOf(w)).find((i) => i.wordId === w.id)!);
    return {
      listen: { sets: [{ kind: 'meaning', labelTh: 'สอบฟัง', questions: plan.listening.map((w) => listeningQuestion(lessonOf(w), w.id, 'meaning')) }] },
      speak: { words: plan.speaking, mic }, read: { items, words: Object.fromEntries(all) },
      write: { chars: [...new Set(plan.writing.flatMap((w) => [...w.hanzi]))] },
    };
  }));
  const settingsView = $derived<Load<{ dryRun: boolean; canRollback: boolean }>>(base ?? { kind: 'ready', data: { dryRun, canRollback } });
  const aboutView = $derived<Load<{ appVersion: string; contentVersion: string }>>({ kind: 'ready', data: { appVersion: services.appVersion, contentVersion: services.contentVersion } });

  async function finish(skill: Skill, r: SkillResult, words: WordOutcome[] = []) {
    if (!lessons || !progress || !lesson) return;
    try {
      const next = recordSkillResult(lessons, progress, lesson.id, skill, r);
      const updated = { ...next, reviews: applyOutcomes(next.reviews, words, services.today()) };
      await services.saveProgress(updated); progress = updated; saved = true; banner = '';
    } catch (e) { fail(e); }
  }
  async function answerReview(wordId: string, ok: boolean) {
    if (!progress) return;
    try { const updated = { ...progress, reviews: applyAnswer(progress.reviews, wordId, ok, services.today()) }; await services.saveProgress(updated); progress = updated; banner = ''; } catch (e) { fail(e); }
  }
  const play = (id: string) => services.playAudio(id);
  const failing = { recognize: async (): Promise<string> => { throw new Error('model-not-ready'); } };
  async function attempt(w: Word): Promise<SpeakingOutcome> {
    if (mic === 'ready' && services.speechModel() === 'first-load') {
      const ok = await new Promise<boolean>((res) => { modelWaiter = res; dlg = { k: 'model', state: 'ask' }; });
      if (!ok) return attemptSpeaking({ mic: 'ready', recognizer: failing, audio: new Uint8Array(), expected: w.hanzi });
    }
    const audio = mic === 'ready' ? await services.record(3500) : new Uint8Array();
    return attemptSpeaking({ mic, recognizer: services.recognizer, audio, expected: w.hanzi });
  }
  async function prepareModel() {
    if (dlg.k !== 'model') return; dlg = { k: 'model', state: 'busy' };
    try { await services.prepareSpeechModel(); dlg = { k: 'none' }; modelWaiter?.(true); } catch { dlg = { k: 'model', state: 'error' }; }
  }
  async function askMic() { dlg = { k: 'mic', state: mic === 'no-mic' ? 'none' : 'ask' }; }
  async function allowMic() { mic = await services.requestMic(); dlg = mic === 'ready' ? { k: 'none' } : { k: 'mic', state: mic === 'no-mic' ? 'none' : 'denied' }; }
  async function report() { reported = await services.copyText(issueReportText(services.appVersion, services.contentVersion, lesson?.id)); }

  async function persistAnswered() { const s = await services.settings.load(); await services.settings.save({ ...s, dryRunPromptAnswered: true }); }
  async function confirmDryRun() {
    if (dlg.k !== 'dryrun') return; const kind = dlg.kind; dlg = { k: 'none' };
    try {
      if (kind === 'enter') services.mode.enterDryRun(); else services.mode.leaveDryRun(true);
      if (kind === 'first-lesson') { services.mode.answerPrompt(); await persistAnswered(); }
      const s = await services.settings.load(); await services.settings.save({ ...s, mode: services.mode.mode });
      dryRun = services.mode.mode === 'dry-run'; await reload();
    } catch (e) { fail(e); }
  }
  async function cancelDryRun() { const first = dlg.k === 'dryrun' && dlg.kind === 'first-lesson'; dlg = { k: 'none' }; if (first) { services.mode.answerPrompt(); try { await persistAnswered(); } catch (e) { fail(e); } } }

  async function doExport() { try { services.saveTextFile(`hanyu-backup-${services.today()}.json`, await services.backup.export()); settingsMsg = { kind: 'ok', text: 'ส่งออกไฟล์สำรองแล้ว (เก็บไว้ในที่ที่ปลอดภัย)' }; } catch { settingsMsg = { kind: 'error', text: 'ส่งออกไม่สำเร็จ' }; } }
  function startImport(text: string) {
    try { dlg = { k: 'import', text, summary: services.backup.inspect(text), state: 'ready' }; settingsMsg = undefined; }
    catch (e) { dlg = { k: 'import', text, state: 'error', errorTh: e instanceof BackupFormatError ? 'ไฟล์นี้เสียหายหรือไม่ใช่ไฟล์สำรองของแอปนี้' : 'อ่านไฟล์ไม่ได้' }; }
  }
  async function confirmImport() {
    if (dlg.k !== 'import') return; const d = dlg; dlg = { ...d, state: 'busy' };
    try { await services.backup.import(d.text); canRollback = true; dlg = { k: 'none' }; settingsMsg = { kind: 'ok', text: 'นำเข้าแล้ว (ความก้าวหน้าจริงถูกแทนที่ ย้อนกลับได้)' }; await reload(); }
    catch { dlg = { ...d, state: 'error', errorTh: 'นำเข้าไม่สำเร็จ ข้อมูลเดิมไม่ถูกเปลี่ยน' }; }
  }
  async function confirmRollback() {
    dlg = { k: 'rollback', state: 'busy' };
    try { const ok = await services.backup.rollback(); dlg = { k: 'rollback', state: ok ? 'done' : 'error' }; if (ok) { canRollback = false; await reload(); } } catch { dlg = { k: 'rollback', state: 'error' }; }
  }
  const NAV = [['today', 'วันนี้'], ['map', 'บทเรียน'], ['pinyin', 'พินอิน'], ['review', 'ทบทวน'], ['progress', 'ก้าวหน้า'], ['settings', 'ตั้งค่า']] as const;
  const current = $derived(['listen', 'speak', 'read', 'write', 'summary'].includes(route) ? 'map' : route === 'exam' ? 'progress' : route === 'about' ? 'settings' : route);
  const retry = () => void reload();
  async function applyUpdate() { dlg = { k: 'version', state: 'busy' }; try { await services.applyUpdate(); } catch { dlg = { k: 'version', state: 'error' }; } }
</script>

{#if route === 'gallery'}
  <Gallery />
{:else}
  <div class="shell">
    <header class="top"><img src={logoUrl} alt="" /><strong style="font-size:20px">พู่กันจีน</strong><span style="flex:1"></span><ModeBadge {dryRun} /></header>
    {#if banner}<div class="notice err" role="alert" style="margin-top:12px">⚠ {banner} <button class="quiet" onclick={() => (banner = '')}>ปิด</button></div>{/if}
    <main id="main" tabindex="-1" style="padding-top:12px">
      {#if route === 'today'}<Today view={todayView} onretry={retry} />
      {:else if route === 'map'}<LessonMap view={mapView} onretry={retry} />
      {:else if route === 'pinyin'}<Pinyin view={pinyinView} {play} onretry={retry} />
      {:else if route === 'lesson'}<LessonScreen view={lessonView} {play} onreport={report} {reported} onretry={retry} />
      {:else if route === 'listen'}{#key arg}<Listen view={listenView} {play} onfinish={(r, w) => finish('listening', r, w)} {saved} onretry={retry} />{/key}
      {:else if route === 'speak'}{#key arg}<Speak view={speakView} {play} {attempt} onrequestmic={askMic} onfinish={(r, w) => finish('speaking', r, w)} {saved} onretry={retry} />{/key}
      {:else if route === 'read'}{#key arg}<Read view={readView} onfinish={(r, w) => finish('reading', r, w)} {saved} onretry={retry} />{/key}
      {:else if route === 'write'}{#key arg}<Write view={writeView} load={services.loadStrokes} onfinish={(r, w) => finish('writing', r, w)} {saved} onretry={retry} />{/key}
      {:else if route === 'review'}<Review view={reviewView} {play} onanswer={answerReview} onretry={retry} />
      {:else if route === 'summary'}<Summary view={sumView} onretry={retry} />
      {:else if route === 'progress'}<ProgressScreen view={progView} onretry={retry} />
      {:else if route === 'exam'}<Exam view={examView} {play} {attempt} onrequestmic={askMic} loadStrokes={services.loadStrokes} onretry={retry} />
      {:else if route === 'settings'}<Settings view={settingsView} message={settingsMsg} onToggleDryRun={() => (dlg = { k: 'dryrun', kind: dryRun ? 'leave' : 'enter' })} onExport={doExport} onImportText={startImport} onRollback={() => (dlg = { k: 'rollback', state: 'ready' })} onretry={retry} />
      {:else if route === 'about'}<About view={aboutView} licences={LICENCES} onreport={report} {reported} />
      {:else}<h1>ไม่พบหน้านี้</h1><p><a href="#/today">กลับหน้าวันนี้</a></p>{/if}
    </main>
    <nav class="tabs" aria-label="เมนูหลัก">{#each NAV as [k, th]}<a href={`#/${k}`} aria-current={current === k ? 'page' : undefined}>{th}</a>{/each}</nav>
  </div>
  {#if dlg.k === 'dryrun'}<DryRunToggle kind={dlg.kind} onconfirm={confirmDryRun} oncancel={cancelDryRun} />{/if}
  {#if dlg.k === 'mic'}<MicPermission state={dlg.state} onallow={allowMic} oncancel={() => (dlg = { k: 'none' })} />{/if}
  {#if dlg.k === 'model'}<ModelDownload state={dlg.state} onconfirm={prepareModel} oncancel={() => { dlg = { k: 'none' }; modelWaiter?.(false); }} />{/if}
  {#if dlg.k === 'import'}<ImportConfirm summary={dlg.summary} state={dlg.state} errorTh={dlg.errorTh} onconfirm={confirmImport} oncancel={() => (dlg = { k: 'none' })} />{/if}
  {#if dlg.k === 'rollback'}<RollbackImport state={dlg.state} onconfirm={confirmRollback} oncancel={() => (dlg = { k: 'none' })} />{/if}
  {#if dlg.k === 'version'}<NewVersion state={dlg.state} onconfirm={applyUpdate} oncancel={() => (dlg = { k: 'none' })} />{/if}
{/if}
