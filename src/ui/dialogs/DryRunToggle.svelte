<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  // UI-DLG-4 (CORE-010). kind: first-lesson (asked once when the first lesson starts) | leave (from settings) | enter
  let { kind, onconfirm, oncancel }: { kind: 'first-lesson' | 'leave' | 'enter'; onconfirm: () => void; oncancel: () => void } = $props();
</script>
<Dialog title={kind === 'enter' ? 'เปิดโหมดทดลอง?' : 'เลิกโหมดทดลอง?'} onclose={oncancel}>
  {#if kind === 'enter'}<p>โหมดทดลองใช้ความก้าวหน้าสมมติที่แยกจากของจริง ลองใช้ได้โดยไม่กระทบคะแนนจริง ข้อมูลจริงไม่ถูกลบ</p>
  {:else}
    {#if kind === 'first-lesson'}<p>คุณกำลังจะเริ่มบทเรียนแรกในโหมดทดลอง</p>{/if}
    <p>ถ้าเลิกโหมดทดลอง คะแนนและการทบทวนจากนี้จะถูกบันทึกเป็นความก้าวหน้า<strong>จริง</strong> ข้อมูลในโหมดทดลองจะไม่ถูกย้ายมา</p>
  {/if}
  {#snippet actions()}
    <button class="quiet" onclick={oncancel}>{kind === 'enter' ? 'ยกเลิก' : 'ใช้โหมดทดลองต่อ'}</button>
    <button class="primary" onclick={onconfirm}>{kind === 'enter' ? 'เปิดโหมดทดลอง' : 'เลิกโหมดทดลอง'}</button>
  {/snippet}
</Dialog>
