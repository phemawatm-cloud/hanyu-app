<script lang="ts">
  import Choices from '../components/Choices.svelte';
  import QuizDone from '../components/QuizDone.svelte';
  import StateBox from '../components/StateBox.svelte';
  import { randomSeed, shuffled } from '../shuffle.ts';
  import Unreviewed from '../components/Unreviewed.svelte';
  import { readingDisplay, scoreReading } from '../../core/reading.ts';
  import type { SkillResult } from '../../core/ports.ts';
  import type { Load, ReadData, WordOutcome } from '../types.ts';
  let { view, onfinish, embedded = false, saved = false, onretry }: { view: Load<ReadData>; onfinish: (r: SkillResult, words?: WordOutcome[]) => void; embedded?: boolean; saved?: boolean; onretry?: () => void } = $props();
  let i = $state(0); let answers = $state<Record<string, string>>({}); let done = $state(false); let seed = $state(randomSeed());
  let showPinyin = $state(true); let showThai = $state(true);
  const items = $derived(view.kind === 'ready' ? shuffled(view.data.items, seed) : []);
  const it = $derived(items[i]);
  const result = $derived(scoreReading(items, answers));
  const shown = $derived(view.kind === 'ready' && it ? readingDisplay(view.data.words[it.wordId], { showPinyin, showThai }) : undefined);
</script>
{#if !embedded}<h1>อ่าน</h1>{/if}
{#if view.kind === 'ready' && items.length}
  <fieldset class="row" style="border:0;padding:0"><legend class="sr">ตัวช่วยอ่าน</legend>
    <label><input type="checkbox" bind:checked={showPinyin} /> แสดงพินอิน</label><label><input type="checkbox" bind:checked={showThai} /> แสดงคำแปลหลังตอบ</label></fieldset>
  {#if done}
    <QuizDone {result} {embedded} {saved} onfinish={() => onfinish(result, items.map((x) => ({ wordId: x.wordId, correct: answers[x.id] === x.answerId })))} />
    {#if !embedded}<button class="quiet" onclick={() => { seed = randomSeed(); i = 0; answers = {}; done = false; }}>ทำใหม่</button>{/if}
  {:else if it && shown}
    <p class="soft" role="status">ข้อ {i + 1} / {items.length}</p>
    <div class="card stack">
      <p>อ่านแล้วเลือกความหมายที่ถูกต้อง</p>
      <p class="han han-xl" style="margin:0">{shown.hanzi}</p>
      {#if shown.pinyin}<p class="han">{shown.pinyin}</p>{/if}
      <Unreviewed reviewed={view.data.words[it.wordId].reviewed} />
      <Choices seed={`${seed}:${it.id}`} options={it.options} answerId={it.answerId} picked={answers[it.id]} onpick={(id) => (answers[it.id] = id)} />
      {#if answers[it.id] !== undefined}
        {#if shown.thai}<p role="status">ความหมาย: <strong>{shown.thai}</strong></p>{/if}
        <button class="primary" onclick={() => { if (i + 1 >= items.length) done = true; else i++; }}>{i + 1 >= items.length ? 'ดูผล' : 'ข้อถัดไป'}</button>
      {/if}
    </div>
  {/if}
{:else}<StateBox {view} {onretry} emptyTh="บทนี้ยังไม่มีแบบฝึกอ่าน" />{/if}
