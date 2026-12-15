<script lang="ts">
  import Audio from '../components/Audio.svelte';
  import StateBox from '../components/StateBox.svelte';
  import Unreviewed from '../components/Unreviewed.svelte';
  import type { Load, ReviewData } from '../types.ts';
  let { view, play, onanswer, onretry }: { view: Load<ReviewData>; play: (id: string) => Promise<void>; onanswer: (wordId: string, correct: boolean) => void; onretry?: () => void } = $props();
  let i = $state(0); let revealed = $state(false); let right = $state(0); let wrong = $state(0);
  // The session keeps the cards it started with: answering a card changes what is "due", and the list must not shift under the learner.
  let started = $state.raw<ReviewData['cards']>();
  $effect(() => { if (!started && view.kind === 'ready') started = view.data.cards; });
  const cards = $derived(started ?? (view.kind === 'ready' ? view.data.cards : []));
  const c = $derived(cards[i]);
  function answer(ok: boolean) { if (!c) return; onanswer(c.wordId, ok); if (ok) right++; else wrong++; revealed = false; i++; }
</script>
<h1>ทบทวนคำ</h1>
{#if cards.length}
  {#if c}
    <p class="soft" role="status">คำที่ {i + 1} / {cards.length}</p>
    <div class="card stack">
      <p class="han han-xl" style="margin:0">{c.hanzi}</p><Unreviewed reviewed={c.reviewed} />
      <Audio clip={c.wordId} {play} label="ฟังเสียง" />
      {#if !revealed}<button class="primary" onclick={() => (revealed = true)}>ดูคำตอบ</button>
      {:else}
        <p class="han">{c.pinyin}</p><p><strong>{c.thai}</strong></p>
        <div class="row"><button onclick={() => answer(true)}>✓ จำได้</button><button class="quiet" onclick={() => answer(false)}>✗ ยังจำไม่ได้</button></div>
      {/if}
    </div>
  {:else}
    <div class="card stack" role="status"><h2 style="margin-top:0" class="good">✓ ทบทวนครบแล้ววันนี้</h2><p>จำได้ {right} คำ · ยังจำไม่ได้ {wrong} คำ (คำที่ยังไม่ได้จะกลับมาพรุ่งนี้)</p><a class="btn primary" href="#/today">กลับหน้าวันนี้</a></div>
  {/if}
{:else}<StateBox view={view.kind === 'ready' ? { kind: 'empty' } : view} {onretry} emptyTh="ไม่มีคำที่ต้องทบทวนวันนี้ กลับมาใหม่หลังเรียนบทเรียน">
  <a class="btn" href="#/map">ไปเรียนบทเรียน</a></StateBox>{/if}
