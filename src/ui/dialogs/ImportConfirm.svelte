<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  import type { BackupSummary } from '../../core/ports.ts';
  // UI-DLG-1: shows what is in the file before anything is replaced. state: ready | busy | error
  let { summary, state = 'ready', errorTh, onconfirm, oncancel }: { summary?: BackupSummary; state?: 'ready' | 'busy' | 'error'; errorTh?: string; onconfirm: () => void; oncancel: () => void } = $props();
</script>
<Dialog title="นำเข้าไฟล์สำรอง?" onclose={oncancel}>
  {#if state === 'error'}
    <div class="notice err" role="alert"><strong>⚠ ใช้ไฟล์นี้ไม่ได้</strong><p>{errorTh ?? 'ไฟล์เสียหายหรือไม่ใช่ไฟล์สำรองของแอปนี้'}</p><p class="small">ข้อมูลเดิมในเครื่องไม่ถูกเปลี่ยน</p></div>
  {:else if summary}
    <p>ไฟล์นี้มี:</p>
    <ul><li>บทที่เรียนจบ {summary.completedLessons} บท</li><li>บทที่มีผลคะแนน {summary.lessonsWithResults} บท</li><li>คำในคิวทบทวน {summary.reviewItems} คำ</li><li class="small soft">สร้างด้วยแอปเวอร์ชัน {summary.exportedWith}</li></ul>
    <p><strong>ความก้าวหน้าจริงที่มีอยู่ในเครื่องจะถูกแทนที่</strong> แต่แอปเก็บสำเนาก่อนนำเข้าไว้ ย้อนกลับได้ในหน้าตั้งค่า (ข้อมูลโหมดทดลองไม่ถูกแตะ)</p>
  {/if}
  {#if state === 'busy'}<div class="row" role="status"><span class="spin" aria-hidden="true"></span>กำลังนำเข้า…</div>{/if}
  {#snippet actions()}
    <button class="quiet" onclick={oncancel}>{state === 'error' ? 'ปิด' : 'ยกเลิก'}</button>
    {#if state !== 'error'}<button class="primary" onclick={onconfirm} disabled={state === 'busy'}>นำเข้า</button>{/if}
  {/snippet}
</Dialog>
