<script lang="ts">
  import Audio from '../components/Audio.svelte';
  import QuizDone from '../components/QuizDone.svelte';
  import StateBox from '../components/StateBox.svelte';
  import Unreviewed from '../components/Unreviewed.svelte';
  import { randomSeed, shuffled } from '../shuffle.ts';
  import type { SkillResult, Word } from '../../core/ports.ts';
  import { TONE_NOTICE_TH, type SpeakingOutcome } from '../../core/speaking.ts';
  import type { Load, SpeakData, WordOutcome } from '../types.ts';
  let { view, play, attempt, onrequestmic, onfinish, embedded = false, saved = false, onretry }: {
    view: Load<SpeakData>; play: (id: string) => Promise<void>; attempt: (w: Word) => Promise<SpeakingOutcome>;
    onrequestmic: () => void; onfinish: (r: SkillResult, words?: WordOutcome[]) => void; embedded?: boolean; saved?: boolean; onretry?: () => void } = $props();
  type Phase = { k: 'idle' } | { k: 'listening' } | { k: 'outcome'; o: SpeakingOutcome } | { k: 'rated'; correct: boolean };
  let i = $state(0); let phase = $state<Phase>({ k: 'idle' }); let results = $state<boolean[]>([]); let done = $state(false); const seed = randomSeed();
  const words = $derived(view.kind === 'ready' ? shuffled(view.data.words, seed) : []);
  const w = $derived(words[i]);
  const result = $derived({ correct: results.filter(Boolean).length, total: results.length });
  async function speak() { if (!w) return; phase = { k: 'listening' }; phase = { k: 'outcome', o: await attempt(w) }; }
  function record(ok: boolean) { results.push(ok); phase = { k: 'rated', correct: ok }; }
  function next() { phase = { k: 'idle' }; if (i + 1 >= words.length) done = true; else i++; }
</script>
{#if !embedded}<h1>พูด</h1>{/if}
{#if view.kind === 'ready' && words.length}
  {#if view.data.mic !== 'ready'}
    <div class="notice" role="alert"><strong>⚠ {view.data.mic === 'denied' ? 'ยังไม่ได้อนุญาตใช้ไมโครโฟน' : 'ไม่พบไมโครโฟน'}</strong>
      <p>ยังฝึกได้โดยฟังเสียงต้นแบบแล้วให้คะแนนตัวเอง</p>{#if view.data.mic === 'denied'}<button onclick={onrequestmic}>ขออนุญาตใช้ไมโครโฟน</button>{/if}</div>
  {/if}
  {#if done}
    <QuizDone {result} {embedded} {saved} onfinish={() => onfinish(result, words.map((x, k) => ({ wordId: x.id, correct: results[k] === true })))} />
  {:else if w}
    <p class="soft" role="status">คำที่ {i + 1} / {words.length}</p>
    <div class="card stack">
      <p>พูดคำนี้ออกเสียงให้ชัด</p>
      <p class="han han-xl" style="margin:0">{w.hanzi}</p><p class="han">{w.pinyin} · {w.thai}</p><Unreviewed reviewed={w.reviewed} />
      <div class="row"><Audio clip={w.id} {play} label="ฟังเสียงต้นแบบ" />
        {#if phase.k === 'idle' && view.data.mic === 'ready'}<button class="primary" onclick={speak}>🎤 เริ่มพูด</button>{/if}</div>
      {#if phase.k === 'listening'}<div class="row" role="status"><span class="spin" aria-hidden="true"></span>กำลังฟังและตรวจคำ…</div>{/if}
      {#if phase.k === 'idle' && view.data.mic !== 'ready'}
        <p>หลังฟังเสียงต้นแบบ แล้วลองพูดตาม คุณพูดตรงหรือไม่?</p>
        <div class="row"><button onclick={() => record(true)}>✓ พูดตรง</button><button class="quiet" onclick={() => record(false)}>✗ ยังไม่ตรง</button></div>
      {/if}
      {#if phase.k === 'outcome' && phase.o.kind === 'judged'}
        <div class="notice" role="status"><strong class={phase.o.correct ? 'good' : 'bad'}>{phase.o.correct ? '✓ พูดถูกคำ' : '✗ ยังไม่ถูกคำ'}</strong><p>ระบบได้ยินว่า: <span class="han">{phase.o.heard || '(ไม่ได้ยิน)'}</span></p><p class="small soft">{TONE_NOTICE_TH}</p></div>
        <button class="primary" onclick={() => { if (phase.k === 'outcome' && phase.o.kind === 'judged') record(phase.o.correct); }}>ตกลง</button>
      {:else if phase.k === 'outcome' && phase.o.kind === 'self-rating'}
        <div class="notice err" role="alert"><strong>⚠ ให้คะแนนตัวเอง</strong><p>{phase.o.messageTh}</p></div>
        <div class="row"><button onclick={() => record(true)}>✓ พูดตรง</button><button class="quiet" onclick={() => record(false)}>✗ ยังไม่ตรง</button></div>
      {/if}
      {#if phase.k === 'rated'}<p class={phase.correct ? 'good' : 'bad'} role="status">{phase.correct ? '✓ นับว่าถูก' : '✗ นับว่ายังไม่ถูก'}</p><button class="primary" onclick={next}>{i + 1 >= words.length ? 'ดูผล' : 'คำถัดไป'}</button>{/if}
    </div>
  {/if}
{:else}<StateBox {view} {onretry} emptyTh="บทนี้ยังไม่มีคำให้ฝึกพูด" />{/if}
