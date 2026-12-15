<script lang="ts">
  import type { Load } from '../types.ts';
  let { view, emptyTh = 'ยังไม่มีข้อมูล', onretry, children }: { view: Load<unknown>; emptyTh?: string; onretry?: () => void; children?: import('svelte').Snippet } = $props();
</script>
{#if view.kind === 'loading'}
  <div class="row" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span><span>กำลังโหลด…</span></div>
{:else if view.kind === 'error'}
  <div class="notice err" role="alert"><strong>⚠ เกิดข้อผิดพลาด</strong><p>{view.messageTh}</p>{#if onretry}<button onclick={onretry}>ลองอีกครั้ง</button>{/if}</div>
{:else if view.kind === 'empty'}
  <div class="notice" role="status"><p>{emptyTh}</p>{@render children?.()}</div>
{/if}
