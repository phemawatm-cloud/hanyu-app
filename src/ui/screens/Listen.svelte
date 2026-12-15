<script lang="ts">
  import Audio from '../components/Audio.svelte';
  import Choices from '../components/Choices.svelte';
  import QuizDone from '../components/QuizDone.svelte';
  import StateBox from '../components/StateBox.svelte';
  import { scoreAnswers } from '../../core/listening.ts';
  import type { SkillResult } from '../../core/ports.ts';
  import type { ListenData, Load, WordOutcome } from '../types.ts';
  let { view, play, onfinish, embedded = false, saved = false, onretry }: { view: Load<ListenData>; play: (id: string) => Promise<void>; onfinish: (r: SkillResult, words?: WordOutcome[]) => void; embedded?: boolean; saved?: boolean; onretry?: () => void } = $props();
  let setIdx = $state(0); let i = $state(0); let answers = $state<Record<string, string>>({}); let done = $state(false);
  const set = $derived(view.kind === 'ready' ? view.data.sets[setIdx] : undefined);
  const q = $derived(set?.questions[i]);
  const result = $derived(set ? scoreAnswers(set.questions, answers) : { correct: 0, total: 0 });
  function pick(id: string) { if (q) answers[q.id] = id; }
  function again(k: number) { setIdx = k; i = 0; answers = {}; done = false; }
</script>
{#if !embedded}<h1>ฟัง</h1>{/if}
{#if view.kind === 'ready' && set}
  {#if !embedded && view.data.sets.length > 1}
    <div class="row" role="tablist" aria-label="รูปแบบคำถาม">{#each view.data.sets as s, k}<button role="tab" class:primary={k === setIdx} aria-selected={k === setIdx} onclick={() => again(k)}>{s.labelTh}</button>{/each}</div>
  {/if}
  {#if done}
    <QuizDone {result} {embedded} {saved} onfinish={() => onfinish(result, set!.questions.map((x) => ({ wordId: x.audioWordId, correct: answers[x.id] === x.answerId })))} />
    {#if !embedded}<button class="quiet" onclick={() => again(setIdx)}>ทำใหม่</button>{/if}
  {:else if q}
    <p class="soft" role="status">ข้อ {i + 1} / {set.questions.length}</p>
    <div class="card stack">
      <p>ฟังแล้วเลือกคำตอบ ({set.labelTh})</p>
      <Audio clip={q.audioWordId} {play} label="เล่นเสียง (เล่นซ้ำได้)" />
      <Choices seed={q.id} options={q.options} answerId={q.answerId} picked={answers[q.id]} onpick={pick} />
      {#if answers[q.id] !== undefined}
        <button class="primary" onclick={() => { if (i + 1 >= set.questions.length) done = true; else i++; }}>{i + 1 >= set.questions.length ? 'ดูผล' : 'ข้อถัดไป'}</button>
      {/if}
    </div>
  {/if}
{:else}<StateBox {view} {onretry} emptyTh="บทนี้ยังไม่มีคำถามฟัง" />{/if}
