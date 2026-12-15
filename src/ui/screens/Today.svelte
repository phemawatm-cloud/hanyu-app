<script lang="ts">
  import StateBox from '../components/StateBox.svelte';
  import type { Load, TodayData } from '../types.ts';
  let { view, onretry }: { view: Load<TodayData>; onretry?: () => void } = $props();
</script>
<h1>วันนี้</h1>
{#if view.kind === 'ready'}
  <div class="grid">
    <section class="card" aria-label="บทเรียนถัดไป">
      <h2 style="margin-top:0">บทเรียนถัดไป</h2>
      {#if view.data.next}
        <p class="han han-md">{view.data.next.title}</p>
        <a class="btn primary" href={`#/lesson/${view.data.next.id}`}>เริ่มบทเรียน {view.data.next.id}</a>
      {:else}
        <p class="good">✓ เรียนครบทุกบทแล้ว</p><a class="btn primary" href="#/exam">ไปสอบรวม</a>
      {/if}
    </section>
    <section class="card" aria-label="ทบทวนคำ">
      <h2 style="margin-top:0">ทบทวนคำ</h2>
      {#if view.data.dueCount > 0}
        <p><strong>{view.data.dueCount}</strong> คำถึงเวลาทบทวนวันนี้</p><a class="btn primary" href="#/review">เริ่มทบทวน</a>
      {:else}<p class="soft">ยังไม่มีคำที่ต้องทบทวนวันนี้</p>{/if}
    </section>
    <section class="card" aria-label="ความก้าวหน้า">
      <h2 style="margin-top:0">ความก้าวหน้า</h2>
      <p>เรียนจบ {view.data.completed} จาก {view.data.total} บท</p>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={view.data.total} aria-valuenow={view.data.completed}><i style={`width:${view.data.total ? (view.data.completed * 100) / view.data.total : 0}%`}></i></div>
      <p><a href="#/progress">ดูรายละเอียด</a></p>
    </section>
  </div>
{:else}
  <StateBox {view} {onretry} emptyTh="ยินดีต้อนรับ ยังไม่เคยเรียนบทไหน เริ่มจากบทแรกได้เลย (โหมดทดลองไม่บันทึกคะแนนจริง)">
    <p><a class="btn primary" href="#/map">เลือกบทเรียน</a></p>
  </StateBox>
{/if}
