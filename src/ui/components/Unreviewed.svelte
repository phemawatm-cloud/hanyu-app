<script lang="ts">
  let { reviewed }: { reviewed: boolean } = $props();
</script>
{#if !reviewed}<span class="tag" title="ยังไม่มีคนรู้จีนตรวจเนื้อหานี้">ยังไม่ตรวจ</span>{/if}
