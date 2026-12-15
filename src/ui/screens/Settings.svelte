<script lang="ts">
  import StateBox from '../components/StateBox.svelte';
  import type { Load } from '../types.ts';
  let { view, onToggleDryRun, onExport, onImportText, onRollback, message, onretry }: {
    view: Load<{ dryRun: boolean; canRollback: boolean }>; onToggleDryRun: () => void; onExport: () => void;
    onImportText: (text: string, fileName: string) => void; onRollback: () => void; message?: { kind: 'ok' | 'error'; text: string }; onretry?: () => void } = $props();
  async function pick(e: Event) {
    const input = e.currentTarget as HTMLInputElement; const f = input.files?.[0]; if (!f) return;
    const text = await f.text(); input.value = ''; onImportText(text, f.name);
  }
</script>
<h1>ตั้งค่า</h1>
{#if message}<div class={`notice ${message.kind === 'error' ? 'err' : ''}`} role={message.kind === 'error' ? 'alert' : 'status'}><strong>{message.kind === 'error' ? '⚠' : '✓'}</strong> {message.text}</div>{/if}
{#if view.kind === 'ready'}
  <section class="card stack"><h2 style="margin-top:0">โหมดทดลอง (dry-run)</h2>
    <p>สถานะ: <strong>{view.data.dryRun ? 'เปิดอยู่ (คะแนนเป็นข้อมูลทดลอง)' : 'ปิดอยู่ (บันทึกเป็นความก้าวหน้าจริง)'}</strong></p>
    <button onclick={onToggleDryRun}>{view.data.dryRun ? 'เลิกโหมดทดลอง…' : 'กลับไปโหมดทดลอง…'}</button></section>
  <section class="card stack" style="margin-top:12px"><h2 style="margin-top:0">สำรองและนำเข้า</h2>
    <p class="small soft">ไฟล์สำรองมีเฉพาะความก้าวหน้าจริงและการตั้งค่า ไม่มีเสียงและไม่มีข้อมูลโหมดทดลอง</p>
    <div class="row"><button onclick={onExport}>⬇ ส่งออกไฟล์สำรอง</button>
      <label class="btn" style="cursor:pointer">⬆ นำเข้าไฟล์สำรอง<input type="file" accept=".json,application/json" onchange={pick} class="sr" /></label>
      {#if view.data.canRollback}<button class="quiet" onclick={onRollback}>↩ ย้อนกลับการนำเข้า…</button>{/if}</div></section>
  <p style="margin-top:16px"><a href="#/about">เกี่ยวกับแอปและสัญญาอนุญาต</a></p>
{:else}<StateBox {view} {onretry} emptyTh="ไม่พบการตั้งค่า" />{/if}
