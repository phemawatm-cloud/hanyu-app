<script lang="ts">
  import Listen from './Listen.svelte';
  import Read from './Read.svelte';
  import Speak from './Speak.svelte';
  import Write from './Write.svelte';
  import StateBox from '../components/StateBox.svelte';
  import { gradeExam, OVERALL_PASS_PERCENT, SKILL_PASS_PERCENT, type ExamGrade } from '../../core/exam.ts';
  import type { Skill, SkillResult, Word } from '../../core/ports.ts';
  import type { SpeakingOutcome } from '../../core/speaking.ts';
  import type { Point } from '../../core/writing.ts';
  import { SKILL_TH, type ExamParts, type Load } from '../types.ts';
  let { view, play, attempt, onrequestmic, loadStrokes, onretry }: {
    view: Load<ExamParts>; play: (id: string) => Promise<void>; attempt: (w: Word) => Promise<SpeakingOutcome>; onrequestmic: () => void;
    loadStrokes: (c: string) => Promise<{ strokes: string[]; medians: Point[][] }>; onretry?: () => void } = $props();
  const ORDER: Skill[] = ['listening', 'speaking', 'reading', 'writing'];
  let step = $state(-1); let results = $state<Partial<Record<Skill, SkillResult>>>({});
  const grade = $derived<ExamGrade | undefined>(step >= 4 && ORDER.every((s) => results[s]) ? gradeExam(results as Record<Skill, SkillResult>) : undefined);
  function finish(s: Skill, r: SkillResult) { results[s] = r; step++; }
</script>
<h1>สอบรวมท้ายหลักสูตร</h1>
{#if view.kind === 'ready'}
  {#if step < 0}
    <div class="card stack"><p>ข้อสอบรวม 4 ส่วน: ฟัง พูด อ่าน เขียน ครอบคลุมคำจากทุกบท</p>
      <p><strong>เกณฑ์ผ่าน:</strong> คะแนนรวม {OVERALL_PASS_PERCENT}% ขึ้นไป และแต่ละทักษะไม่ต่ำกว่า {SKILL_PASS_PERCENT}%</p>
      <p class="small soft">แนะนำให้เรียนครบทุกบทก่อน แต่เริ่มสอบได้ทุกเมื่อ ส่วนพูดใช้ไมโครโฟน ถ้าไม่ได้ใช้จะให้คะแนนตัวเอง</p>
      <button class="primary" onclick={() => (step = 0)}>เริ่มสอบ</button></div>
  {:else if step < 4}
    <p class="soft" role="status">ส่วนที่ {step + 1} / 4: {SKILL_TH[ORDER[step]]}</p>
    {#key step}
      {#if step === 0}<Listen view={{ kind: 'ready', data: view.data.listen }} {play} embedded onfinish={(r) => finish('listening', r)} />
      {:else if step === 1}<Speak view={{ kind: 'ready', data: view.data.speak }} {play} {attempt} {onrequestmic} embedded onfinish={(r) => finish('speaking', r)} />
      {:else if step === 2}<Read view={{ kind: 'ready', data: view.data.read }} embedded onfinish={(r) => finish('reading', r)} />
      {:else}<Write view={{ kind: 'ready', data: view.data.write }} load={loadStrokes} embedded onfinish={(r) => finish('writing', r)} />{/if}
    {/key}
  {:else if grade}
    <div class="card stack" role="status">
      <h2 style="margin-top:0" class={grade.passed ? 'good' : 'bad'}>{grade.passed ? '✓ ผ่านการสอบรวม' : '✗ ยังไม่ผ่านการสอบรวม'}</h2>
      <p>คะแนนรวม {grade.overallPercent.toFixed(1)}% (ต้องการ {OVERALL_PASS_PERCENT}%) {grade.overallOk ? '✓' : '✗'}</p>
      <table><thead><tr><th>ทักษะ</th><th>คะแนน</th><th>เกณฑ์ {SKILL_PASS_PERCENT}%</th></tr></thead><tbody>
        {#each ORDER as s}<tr><td>{SKILL_TH[s]}</td><td>{results[s]!.correct} / {results[s]!.total} ({grade.skillPercent[s].toFixed(0)}%)</td><td>{grade.weakSkills.includes(s) ? '✗ ต่ำกว่าเกณฑ์' : '✓ ผ่าน'}</td></tr>{/each}</tbody></table>
      {#if !grade.passed}<p>ทบทวนทักษะที่ต่ำกว่าเกณฑ์ แล้วสอบใหม่ได้</p>{/if}
      <div class="row"><button onclick={() => { step = -1; results = {}; }}>สอบใหม่</button><a class="btn" href="#/progress">ดูความก้าวหน้า</a></div>
    </div>
  {/if}
{:else}<StateBox {view} {onretry} emptyTh="ยังไม่มีเนื้อหาสำหรับข้อสอบ" />{/if}
