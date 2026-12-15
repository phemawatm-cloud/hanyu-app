<script lang="ts">
  import StateBox from '../components/StateBox.svelte';
  import { SKILL_TH, type Load, type SummaryData } from '../types.ts';
  import { SKILLS } from '../../core/curriculum.ts';
  let { view, onretry }: { view: Load<SummaryData>; onretry?: () => void } = $props();
</script>
<h1>สรุปบท</h1>
{#if view.kind === 'ready'}
  <p class="han han-md">{view.data.lessonId} {view.data.title}</p>
  <p class:good={view.data.completed} role="status">{view.data.completed ? '✓ เรียนจบบทนี้แล้ว (ครบ 4 ทักษะ)' : 'ยังไม่ครบ 4 ทักษะ: ทำทักษะที่ยังขาดให้ครบเพื่อจบบท'}</p>
  <div class="grid">
    {#each SKILLS as s}
      {@const r = view.data.skills[s]}
      <section class="card"><h2 style="margin-top:0">{SKILL_TH[s]}</h2>
        {#if r}<p>{r.correct} / {r.total} ({r.percent}%)</p><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={r.percent ?? 0}><i style={`width:${r.percent ?? 0}%`}></i></div>
        {:else}<p class="soft">– ยังไม่ได้ทำ</p><a href={`#/${s === 'listening' ? 'listen' : s === 'speaking' ? 'speak' : s === 'reading' ? 'read' : 'write'}/${view.data.lessonId}`}>ทำเลย</a>{/if}
      </section>
    {/each}
  </div>
  <p class="row" style="margin-top:16px">{#if view.data.completed && view.data.nextLessonId}<a class="btn primary" href={`#/lesson/${view.data.nextLessonId}`}>บทถัดไป {view.data.nextLessonId}</a>{/if}<a class="btn" href="#/map">แผนที่บทเรียน</a></p>
{:else}<StateBox {view} {onretry} emptyTh="ยังไม่มีผลของบทนี้" />{/if}
