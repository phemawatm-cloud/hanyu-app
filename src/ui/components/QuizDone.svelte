<script lang="ts">
  import type { SkillResult } from '../../core/ports.ts';
  let { result, embedded = false, onfinish, saved = false }: { result: SkillResult; embedded?: boolean; onfinish: () => void; saved?: boolean } = $props();
  const pct = $derived(result.total ? Math.round((result.correct * 100) / result.total) : 0);
</script>
<div class="card stack" role="status">
  <h2 style="margin-top:0">ผลของคุณ: {result.correct} / {result.total} ({pct}%)</h2>
  <div class="bar" aria-hidden="true"><i style={`width:${pct}%`}></i></div>
  {#if !saved}<button class="primary" onclick={onfinish}>{embedded ? 'ไปต่อ' : 'บันทึกผล'}</button>{:else}<p class="good">✓ บันทึกแล้ว</p>{/if}
</div>
