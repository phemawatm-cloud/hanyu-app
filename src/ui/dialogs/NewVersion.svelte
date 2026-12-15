<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  // UI-DLG-6 (DATA-009): a new version is ready; progress is kept. state: ask | busy | error
  let { state = 'ask', onconfirm, oncancel }: { state?: 'ask' | 'busy' | 'error'; onconfirm: () => void; oncancel: () => void } = $props();
</script>
<Dialog title="มีเวอร์ชันใหม่" onclose={oncancel}>
  {#if state === 'error'}<div class="notice err" role="alert"><strong>⚠ อัปเดตไม่สำเร็จ</strong><p>ยังใช้เวอร์ชันเดิมได้ตามปกติ ลองอีกครั้งภายหลัง</p></div>
  {:else}<p>มีเวอร์ชันใหม่ของแอปพร้อมใช้ การอัปเดตไม่ลบความก้าวหน้าของคุณ แอปจะโหลดหน้าใหม่หนึ่งครั้ง</p>{/if}
  {#if state === 'busy'}<div class="row" role="status"><span class="spin" aria-hidden="true"></span>กำลังอัปเดต…</div>{/if}
  {#snippet actions()}
    <button class="quiet" onclick={oncancel}>{state === 'error' ? 'ปิด' : 'ไว้ทีหลัง'}</button>
    {#if state !== 'busy'}<button class="primary" onclick={onconfirm}>{state === 'error' ? 'ลองอีกครั้ง' : 'อัปเดตเลย'}</button>{/if}
  {/snippet}
</Dialog>
