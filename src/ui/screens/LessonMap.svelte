<script lang="ts">
  import StateBox from '../components/StateBox.svelte';
  import { SKILL_TH, STATUS_TH, type Load, type MapData } from '../types.ts';
  import { SKILLS } from '../../core/curriculum.ts';
  let { view, onretry }: { view: Load<MapData>; onretry?: () => void } = $props();
</script>
<h1>แผนที่บทเรียน</h1>
{#if view.kind === 'ready'}
  <ol class="grid" style="list-style:none;padding:0">
    {#each view.data.lessons as l (l.id)}
      <li>
        {#if l.status === 'locked'}
          <div class="card" aria-disabled="true"><strong>{l.id}</strong> <span class="tag mode">🔒 {STATUS_TH.locked}</span><p class="han han-md">{l.title}</p><p class="small soft">เรียนบทก่อนหน้าให้จบก่อน</p></div>
        {:else}
          <a class="card link" href={`#/lesson/${l.id}`}>
            <strong>{l.id}</strong> <span class="tag mode">{l.status === 'done' ? '✓' : '▶'} {STATUS_TH[l.status]}</span>
            <p class="han han-md">{l.title}</p>
            <p class="small soft">{l.wordCount} คำ · {#each SKILLS as s, i}{#if i}, {/if}{SKILL_TH[s]} {l.skills[s] ? `${l.skills[s]!.percent}%` : '–'}{/each}</p>
          </a>
        {/if}
      </li>
    {/each}
  </ol>
{:else}<StateBox {view} {onretry} emptyTh="ยังไม่มีบทเรียนในเครื่อง" />{/if}
