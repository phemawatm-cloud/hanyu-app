<script lang="ts">
  import StateBox from '../components/StateBox.svelte';
  import type { AboutData, Licence, Load } from '../types.ts';
  let { view, licences, onreport, reported = false, onretry }: { view: Load<AboutData>; licences: Licence[]; onreport: () => void; reported?: boolean; onretry?: () => void } = $props();
</script>
<h1>เกี่ยวกับ</h1>
{#if view.kind === 'ready'}
  <section class="card stack"><h2 style="margin-top:0">พู่กันจีน</h2>
    <p>แอปเรียนภาษาจีน HSK 1 ฟัง พูด อ่าน เขียน ใช้ได้ออฟไลน์ ไม่มีบัญชีผู้ใช้</p>
    <p class="small">เวอร์ชันแอป {view.data.appVersion} · เวอร์ชันเนื้อหา {view.data.contentVersion}</p>
    <div class="notice"><strong>ความเป็นส่วนตัว</strong><p>แอปไม่มีล็อกอิน ความก้าวหน้าเก็บในเครื่องนี้เท่านั้น คนที่ใช้เครื่อง/เบราว์เซอร์เดียวกันจะเห็นความก้าวหน้าของคุณได้ เสียงไม่ถูกส่งออกและไม่ถูกบันทึก</p></div>
    <div class="notice"><strong>เนื้อหายังไม่ผ่านการตรวจ</strong><p>คำแปล ประโยค บทสนทนา และเสียงสังเคราะห์ยังไม่มีคนรู้ภาษาจีนตรวจ สิ่งที่มีป้าย "ยังไม่ตรวจ" อาจมีข้อผิดพลาด</p></div>
    <div class="row"><button onclick={onreport}>📋 คัดลอกข้อความแจ้งจุดผิด</button>{#if reported}<span class="good small" role="status">✓ คัดลอกแล้ว ส่งเองถึงผู้ดูแล (มีเฉพาะเลขเวอร์ชัน)</span>{/if}</div></section>
  <h2>สัญญาอนุญาตของส่วนประกอบ</h2>
  <table><thead><tr><th>ส่วนประกอบ</th><th>สัญญา</th><th>ใช้ทำอะไร</th></tr></thead><tbody>
    {#each licences as l}<tr><td>{l.name}</td><td>{l.licence}</td><td>{l.use}</td></tr>{/each}</tbody></table>
  <p class="small soft">ข้อความสัญญาฉบับเต็มอยู่ในไฟล์ที่มากับแอป (content/…/LICENSE, ARPHICPL.TXT)</p>
{:else}<StateBox {view} {onretry} emptyTh="ไม่พบข้อมูลเวอร์ชัน" />{/if}
