<script lang="ts">
  import Audio from '../components/Audio.svelte';
  import StateBox from '../components/StateBox.svelte';
  import Unreviewed from '../components/Unreviewed.svelte';
  import { SKILL_TH, STATUS_TH, type LessonData, type Load } from '../types.ts';
  import { SKILLS } from '../../core/curriculum.ts';
  let { view, play, onreport, reported = false, onretry }: { view: Load<LessonData>; play: (id: string) => Promise<void>; onreport?: () => void; reported?: boolean; onretry?: () => void } = $props();
  let tab = $state<'words' | 'sentences' | 'dialogues'>('words');
  const TABS = [['words', 'คำศัพท์'], ['sentences', 'ประโยค'], ['dialogues', 'บทสนทนา']] as const;
</script>
{#if view.kind === 'ready'}
  {@const l = view.data.lesson}
  <h1>{l.id} <span class="han">{l.title}</span></h1>
  {#if view.data.status === 'locked'}
    <div class="notice" role="alert"><strong>🔒 {STATUS_TH.locked}</strong><p>เรียนบทก่อนหน้าให้จบก่อน แล้วบทนี้จะเปิดเอง</p><a class="btn" href="#/map">กลับแผนที่บทเรียน</a></div>
  {:else}
    <div class="row" role="tablist" aria-label="เนื้อหาบทเรียน">
      {#each TABS as [k, th]}<button role="tab" class:primary={tab === k} aria-selected={tab === k} onclick={() => (tab = k)}>{th}</button>{/each}
    </div>
    {#if tab === 'words'}
      <ul class="stack" style="list-style:none;padding:0">
        {#each l.words as w (w.id)}
          <li class="card row"><span class="han han-lg">{w.hanzi}</span><span style="flex:1"><strong>{w.pinyin}</strong><br />{w.thai}</span><Unreviewed reviewed={w.reviewed} /><Audio clip={w.id} {play} label={`ฟัง ${w.hanzi}`} /></li>
        {/each}
      </ul>
    {:else if tab === 'sentences'}
      {#if l.sentences?.length}
        <ul class="stack" style="list-style:none;padding:0">
          {#each l.sentences as s (s.id)}<li class="card"><p class="han han-md">{s.hanzi}</p><p><strong>{s.pinyin}</strong><br />{s.thai}</p><Unreviewed reviewed={s.reviewed} /> <Audio clip={s.id} {play} label="ฟังประโยค" /></li>{/each}
        </ul>
      {:else}<div class="notice">บทนี้ยังไม่มีประโยค</div>{/if}
    {:else}
      {#each l.dialogues ?? [] as d (d.id)}
        <section class="card" style="margin-top:12px"><h2 style="margin-top:0">{d.title}</h2>
          <ul class="stack" style="list-style:none;padding:0">
            {#each d.lines as ln, i}<li class="row"><strong aria-label={`ผู้พูด ${ln.speaker}`}>{ln.speaker}:</strong><span style="flex:1"><span class="han han-md">{ln.hanzi}</span><br />{ln.pinyin}<br />{ln.thai}</span><Unreviewed reviewed={ln.reviewed} /><Audio clip={`${d.id}-${i + 1}`} {play} label={`ฟังบรรทัด ${i + 1}`} /></li>{/each}
          </ul></section>
      {:else}<div class="notice">บทนี้ยังไม่มีบทสนทนา</div>{/each}
    {/if}
    <h2>ฝึก 4 ทักษะ</h2>
    <div class="row">{#each SKILLS as s}<a class="btn primary" href={`#/${s === 'listening' ? 'listen' : s === 'speaking' ? 'speak' : s === 'reading' ? 'read' : 'write'}/${l.id}`}>{SKILL_TH[s]}</a>{/each}<a class="btn" href={`#/summary/${l.id}`}>สรุปบท</a></div>
    <p class="small soft" style="margin-top:20px">เนื้อหาเวอร์ชัน {view.data.contentVersion}</p>
    <button class="quiet" onclick={onreport}>📋 คัดลอกข้อความแจ้งจุดผิด</button>{#if reported}<span class="good small" role="status"> ✓ คัดลอกแล้ว ส่งให้ผู้ดูแลเอง (มีเฉพาะเลขเวอร์ชันและรหัสบท)</span>{/if}
  {/if}
{:else}<h1>บทเรียน</h1><StateBox {view} {onretry} emptyTh="ไม่พบบทเรียนนี้" />{/if}
