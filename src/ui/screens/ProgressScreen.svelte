<script lang="ts">
  import StateBox from '../components/StateBox.svelte';
  import { SKILL_TH, type Load, type ProgressData } from '../types.ts';
  import { SKILLS } from '../../core/curriculum.ts';
  let { view, onretry }: { view: Load<ProgressData>; onretry?: () => void } = $props();
</script>
<h1>ความก้าวหน้า</h1>
{#if view.kind === 'ready'}
  <section class="card"><h2 style="margin-top:0">หลักสูตร</h2><p>เรียนจบ {view.data.completed} จาก {view.data.total} บท · ทบทวนวันนี้ {view.data.dueCount} คำ</p>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={view.data.total} aria-valuenow={view.data.completed}><i style={`width:${view.data.total ? (view.data.completed * 100) / view.data.total : 0}%`}></i></div></section>
  <h2>คะแนนรวมแต่ละทักษะ</h2>
  <div class="grid">{#each SKILLS as s}{@const r = view.data.skills[s]}
    <section class="card"><h3 style="margin-top:0">{SKILL_TH[s]}</h3>{#if r.total}<p>{r.correct} / {r.total} ({r.percent}%)</p><div class="bar" aria-hidden="true"><i style={`width:${r.percent}%`}></i></div>{:else}<p class="soft">– ยังไม่ได้ทำ</p>{/if}</section>{/each}</div>
  <p style="margin-top:16px"><a class="btn" href="#/exam">สอบรวมท้ายหลักสูตร</a></p>
{:else}<StateBox {view} {onretry} emptyTh="ยังไม่มีความก้าวหน้า เริ่มเรียนบทแรกแล้วกลับมาดู"><a class="btn primary" href="#/map">เลือกบทเรียน</a></StateBox>{/if}
