<script lang="ts">
  // One multiple-choice question. Right/wrong is shown with a mark and words, never colour alone.
  import { shuffled } from '../shuffle.ts';
  let { options, answerId, picked, onpick, locked = false, seed = '' }: { options: { id: string; label: string }[]; answerId: string; picked?: string; onpick: (id: string) => void; locked?: boolean; seed?: string } = $props();
  const ordered = $derived(shuffled(options, seed + answerId));
</script>
<div class="stack" role="group" aria-label="ตัวเลือก">
  {#each ordered as o (o.id)}
    {@const shown = picked !== undefined}
    <button class="choice" class:right={shown && o.id === answerId} class:wrong={shown && o.id === picked && o.id !== answerId}
      disabled={locked} onclick={() => { if (!shown) onpick(o.id); }} aria-pressed={picked === o.id}>
      <span class="han">{o.label}</span>
      {#if shown && o.id === answerId}<span class="good"> ✓ ถูก</span>{/if}
      {#if shown && o.id === picked && o.id !== answerId}<span class="bad"> ✗ ไม่ถูก</span>{/if}
    </button>
  {/each}
</div>
