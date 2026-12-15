<script lang="ts">
  import Audio from '../components/Audio.svelte';
  import StateBox from '../components/StateBox.svelte';
  import Unreviewed from '../components/Unreviewed.svelte';
  import type { Load, PinyinData } from '../types.ts';
  let { view, play, onretry }: { view: Load<PinyinData>; play: (id: string) => Promise<void>; onretry?: () => void } = $props();
  const TONES = [
    { n: 1, mark: 'mā', th: 'เสียงที่ 1: ระดับสูง ค้างเสมอ' }, { n: 2, mark: 'má', th: 'เสียงที่ 2: ขึ้น เหมือนถามว่า "หือ?"' },
    { n: 3, mark: 'mǎ', th: 'เสียงที่ 3: ต่ำลงแล้วขึ้นเล็กน้อย' }, { n: 4, mark: 'mà', th: 'เสียงที่ 4: ตกลงเร็ว เหมือนสั่ง' }, { n: 5, mark: 'ma', th: 'เสียงเบา: สั้น ไม่มีเครื่องหมาย' },
  ];
  const INITIALS = 'b p m f · d t n l · g k h · j q x · zh ch sh r · z c s · y w';
  const FINALS = 'a o e i u ü · ai ei ao ou · an en ang eng ong · er';
</script>
<h1>พินอินและวรรณยุกต์ <Unreviewed reviewed={false} /></h1>
<p class="soft">พินอินคือตัวอักษรโรมันที่บอกเสียงอ่านภาษาจีน จีนกลางมี 4 วรรณยุกต์กับเสียงเบา</p>
<section class="card" aria-label="วรรณยุกต์"><h2 style="margin-top:0">วรรณยุกต์</h2>
  <table><thead><tr><th>เสียง</th><th>ตัวอย่าง</th><th>ลักษณะ</th></tr></thead><tbody>
    {#each TONES as t}<tr><td>{t.n === 5 ? 'เบา' : t.n}</td><td class="han han-md">{t.mark}</td><td>{t.th}</td></tr>{/each}
  </tbody></table></section>
<section class="card" style="margin-top:12px"><h2 style="margin-top:0">พยัญชนะและสระ</h2>
  <p><strong>พยัญชนะต้น:</strong> <span class="han">{INITIALS}</span></p><p><strong>สระ:</strong> <span class="han">{FINALS}</span></p>
  <p class="small soft">ตารางนี้สรุปโดยย่อ เสียงที่ไทยไม่มี (เช่น ü, zh, ch, sh, r, q, x) ให้ฟังเสียงต้นแบบจากคำศัพท์ในบทที่ 1</p></section>
<h2>ฟังตัวอย่างจากบทที่ 1</h2>
{#if view.kind === 'ready'}
  {#each view.data.examples as g}
    <h3>เสียงที่ {g.tone === 5 ? 'เบา' : g.tone}</h3>
    <ul style="list-style:none;padding:0" class="stack">
      {#each g.words as w (w.id)}<li class="row"><span class="han han-md">{w.hanzi}</span><span>{w.pinyin} · {w.thai}</span><Audio clip={w.id} {play} label={`ฟัง ${w.hanzi}`} /></li>{/each}
    </ul>
  {/each}
{:else}<StateBox {view} {onretry} emptyTh="ยังไม่มีคำตัวอย่าง (ไม่พบบทที่ 1)" />{/if}
