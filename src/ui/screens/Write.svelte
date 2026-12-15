<script lang="ts">
  import QuizDone from '../components/QuizDone.svelte';
  import StateBox from '../components/StateBox.svelte';
  import type { SkillResult } from '../../core/ports.ts';
  import type { Point } from '../../core/writing.ts';
  import { BASELINE, createWritingSession, STROKE_ERROR_TH } from '../writing-session.ts';
  import type { Load, WordOutcome, WriteData } from '../types.ts';
  type Strokes = { strokes: string[]; medians: Point[][] };
  let { view, load, onfinish, embedded = false, saved = false, onretry }: { view: Load<WriteData>; load: (c: string) => Promise<Strokes>; onfinish: (r: SkillResult, words?: WordOutcome[]) => void; embedded?: boolean; saved?: boolean; onretry?: () => void } = $props();
  let i = $state(0); let data = $state<Load<Strokes>>({ kind: 'loading' }); let session = $state<ReturnType<typeof createWritingSession>>();
  let nextIdx = $state(0); let message = $state(''); let showHint = $state(false); let drawing = $state<Point[]>([]);
  let outcomes = $state<boolean[]>([]); let done = $state(false); let svg: SVGSVGElement | undefined = $state();
  const chars = $derived(view.kind === 'ready' ? view.data.chars : []);
  const result = $derived({ correct: outcomes.filter(Boolean).length, total: outcomes.length });
  const finished = $derived(data.kind === 'ready' && nextIdx >= data.data.medians.length);
  $effect(() => {
    const c = chars[i]; if (!c) return;
    data = { kind: 'loading' }; session = undefined; nextIdx = 0; message = ''; showHint = false; drawing = [];
    load(c).then((d) => { data = { kind: 'ready', data: d }; session = createWritingSession(d.medians); })
      .catch(() => { data = { kind: 'error', messageTh: `ไม่พบข้อมูลลำดับขีดของ ${c}` }; });
  });
  const pt = (e: PointerEvent): Point => { const r = svg!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1024, ((e.clientY - r.top) / r.height) * 1024]; };
  function down(e: PointerEvent) { if (!session || session.done) return; svg!.setPointerCapture(e.pointerId); drawing = [pt(e)]; message = ''; }
  function move(e: PointerEvent) { if (drawing.length) drawing = [...drawing, pt(e)]; }
  function up() {
    if (!session || drawing.length === 0) return;
    const r = session.attempt(drawing); drawing = [];
    if (r.ok) { nextIdx = r.next; message = r.done ? '✓ เขียนครบทุกขีดแล้ว' : '✓ ถูกต้อง ไปขีดต่อไป'; } else message = `✗ ${STROKE_ERROR_TH[r.reason!]}`;
  }
  function nextChar(ok: boolean) { outcomes.push(ok); if (i + 1 >= chars.length) done = true; else i++; }
  const path = (pts: Point[]) => pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(0)} ${y.toFixed(0)}`).join('');
</script>
{#if !embedded}<h1>เขียน</h1>{/if}
{#if view.kind === 'ready' && chars.length}
  {#if done}
    <QuizDone {result} {embedded} {saved} onfinish={() => onfinish(result, chars.flatMap((c, k) => (view.kind === 'ready' && view.data.wordIdByChar?.[c] ? [{ wordId: view.data.wordIdByChar[c], correct: outcomes[k] === true }] : [])))} />
  {:else}
    <p class="soft" role="status">ตัวอักษรที่ {i + 1} / {chars.length}</p>
    <div class="card stack">
      <p>เขียนตัว <strong class="han han-md">{chars[i]}</strong> ตามลำดับขีด ลากด้วยนิ้วหรือเมาส์ <span class="small soft">(การลากเส้นใช้สัมผัสหรือเมาส์เท่านั้น แต่ปุ่มข้ามใช้คีย์บอร์ดได้)</span></p>
      {#if data.kind === 'ready' && session}
        <svg bind:this={svg} class="pad" viewBox="0 0 1024 1024" role="img" aria-label={`พื้นที่เขียนตัว ${chars[i]} ขีดที่ ${nextIdx + 1} จาก ${data.data.strokes.length}`}
          onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} style="touch-action:none;width:min(100%,360px);background:var(--card);border:2px solid var(--ink);border-radius:12px">
          <g transform={`scale(1,-1) translate(0,-${BASELINE})`}>
            {#each data.data.strokes as d, k}
              {#if k < nextIdx}<path {d} fill="var(--ink)" />{:else if showHint && k === nextIdx}<path {d} fill="none" stroke="var(--accent)" stroke-width="22" stroke-dasharray="40 30" />{/if}
            {/each}
          </g>
          {#if drawing.length}<path d={path(drawing)} fill="none" stroke="var(--accent)" stroke-width="28" stroke-linecap="round" stroke-linejoin="round" />{/if}
        </svg>
        <p role="status" class={message.startsWith('✓') ? 'good' : 'bad'}>{message}</p>
        <div class="row">
          <button class="quiet" onclick={() => (showHint = !showHint)} aria-pressed={showHint}>💡 {showHint ? 'ซ่อนตัวช่วย' : 'ดูขีดถัดไป'}</button>
          <button class="quiet" onclick={() => { session = createWritingSession(data.kind === 'ready' ? data.data.medians : []); nextIdx = 0; message = ''; }}>เริ่มตัวนี้ใหม่</button>
          {#if finished}<button class="primary" onclick={() => nextChar(session!.mistakes === 0)}>ตัวถัดไป</button>
          {:else}<button class="quiet" onclick={() => nextChar(false)}>ข้ามตัวนี้ (นับว่าไม่ถูก)</button>{/if}
        </div>
      {:else}<StateBox view={data} onretry={onretry} />{#if data.kind === 'error'}<button class="quiet" onclick={() => nextChar(false)}>ข้ามตัวนี้</button>{/if}{/if}
    </div>
  {/if}
{:else}<StateBox {view} {onretry} emptyTh="บทนี้ยังไม่มีตัวอักษรให้ฝึกเขียน" />{/if}
