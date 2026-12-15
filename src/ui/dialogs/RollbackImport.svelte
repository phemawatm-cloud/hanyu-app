<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  // UI-DLG-2: put back the data that the last import replaced. state: ready | busy | error | done
  let { state = 'ready', onconfirm, oncancel }: { state?: 'ready' | 'busy' | 'error' | 'done'; onconfirm: () => void; oncancel: () => void } = $props();
</script>
<Dialog title="ย้อนกลับการนำเข้า?" onclose={oncancel}>
  {#if state === 'done'}<p class="good" role="status">✓ ย้อนกลับแล้ว ข้อมูลกลับเป็นเหมือนก่อนนำเข้า</p>
  {:else if state === 'error'}<div class="notice err" role="alert"><strong>⚠ ย้อนกลับไม่ได้</strong><p>ไม่พบสำเนาก่อนนำเข้า</p></div>
  {:else}<p>ความก้าวหน้าจริงจะกลับเป็นเหมือนก่อนนำเข้าไฟล์ครั้งล่าสุด สิ่งที่ทำหลังนำเข้าจะหายไป</p>{/if}
  {#if state === 'busy'}<div class="row" role="status"><span class="spin" aria-hidden="true"></span>กำลังย้อนกลับ…</div>{/if}
  {#snippet actions()}
    <button class="quiet" onclick={oncancel}>{state === 'done' || state === 'error' ? 'ปิด' : 'ยกเลิก'}</button>
    {#if state === 'ready' || state === 'busy'}<button class="primary" onclick={onconfirm} disabled={state === 'busy'}>ย้อนกลับ</button>{/if}
  {/snippet}
</Dialog>
