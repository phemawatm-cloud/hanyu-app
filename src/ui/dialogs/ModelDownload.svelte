<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  // UI-DLG-5 (DATA-006): the first use of speaking prepares the speech model that ships with the app. state: ask | busy | error
  let { state = 'ask', onconfirm, oncancel }: { state?: 'ask' | 'busy' | 'error'; onconfirm: () => void; oncancel: () => void } = $props();
</script>
<Dialog title="เตรียมโมเดลรู้จำเสียง" onclose={oncancel}>
  {#if state === 'error'}<div class="notice err" role="alert"><strong>⚠ เตรียมโมเดลไม่สำเร็จ</strong><p>ฝึกพูดแบบให้คะแนนตัวเองได้ หรือลองใหม่ภายหลัง</p></div>
  {:else}<p>ครั้งแรกที่ฝึกพูด แอปต้องเตรียมโมเดลรู้จำเสียงขนาดประมาณ 44 MB จากไฟล์ที่มากับแอปเอง ใช้เวลาสักครู่ และทำครั้งเดียวต่อเครื่อง</p>
    <p class="small soft">โมเดลทำงานในเครื่อง ไม่ใช้อินเทอร์เน็ต ไม่ส่งเสียงไปที่ใด</p>{/if}
  {#if state === 'busy'}<div class="row" role="status"><span class="spin" aria-hidden="true"></span>กำลังเตรียม…</div>{/if}
  {#snippet actions()}
    <button class="quiet" onclick={oncancel}>{state === 'error' ? 'ปิด' : 'ภายหลัง'}</button>
    {#if state !== 'busy'}<button class="primary" onclick={onconfirm}>{state === 'error' ? 'ลองอีกครั้ง' : 'เตรียมเลย'}</button>{/if}
  {/snippet}
</Dialog>
