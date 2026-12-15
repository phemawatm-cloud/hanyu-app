<script lang="ts">
  let { dryRun }: { dryRun: boolean } = $props();
</script>
{#if dryRun}<span class="tag mode" role="status">โหมดทดลอง (dry-run) · คะแนนไม่ถูกบันทึกเป็นของจริง</span>{/if}
