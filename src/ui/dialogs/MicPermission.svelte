<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  // UI-DLG-3: ask before the browser asks. state: ask | denied | none (no microphone found)
  let { state = 'ask', onallow, oncancel }: { state?: 'ask' | 'denied' | 'none'; onallow: () => void; oncancel: () => void } = $props();
</script>
<Dialog title="ใช้ไมโครโฟนเพื่อฝึกพูด" onclose={oncancel}>
  {#if state === 'ask'}
    <p>แอปจะฟังเสียงของคุณเพื่อตรวจว่าพูดถูกคำหรือไม่ เสียงถูกประมวลผลในเครื่องนี้ ไม่ถูกส่งออกไปที่ใด และไม่ถูกบันทึก</p><p class="small soft">เบราว์เซอร์จะถามขออนุญาตอีกครั้ง</p>
  {:else if state === 'denied'}
    <div class="notice err" role="alert"><strong>⚠ ยังไม่ได้อนุญาต</strong><p>เปิดสิทธิ์ไมโครโฟนให้เว็บนี้ในการตั้งค่าเบราว์เซอร์ แล้วลองอีกครั้ง หรือฝึกต่อโดยฟังเสียงต้นแบบแล้วให้คะแนนตัวเอง</p></div>
  {:else}
    <div class="notice err" role="alert"><strong>⚠ ไม่พบไมโครโฟน</strong><p>ฝึกต่อได้โดยฟังเสียงต้นแบบแล้วให้คะแนนตัวเอง</p></div>
  {/if}
  {#snippet actions()}
    <button class="quiet" onclick={oncancel}>{state === 'ask' ? 'ไม่ใช้ตอนนี้' : 'ฝึกแบบให้คะแนนตัวเอง'}</button>
    {#if state !== 'none'}<button class="primary" onclick={onallow}>{state === 'ask' ? 'ดำเนินการต่อ' : 'ลองอีกครั้ง'}</button>{/if}
  {/snippet}
</Dialog>
