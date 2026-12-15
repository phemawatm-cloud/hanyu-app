<script lang="ts">
  let { clip, play, label = 'ฟังเสียง' }: { clip: string; play: (id: string) => Promise<void>; label?: string } = $props();
  let busy = $state(false); let failed = $state(false);
  async function go() { busy = true; failed = false; try { await play(clip); } catch { failed = true; } finally { busy = false; } }
</script>
<button class="quiet" onclick={go} disabled={busy} aria-label={label}>🔊 {label}</button>
{#if failed}<span class="bad small" role="alert">⚠ เล่นเสียงไม่ได้</span>{/if}
