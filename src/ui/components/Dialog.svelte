<script lang="ts">
  import { getContext } from 'svelte';
  // Native <dialog>: focus stays inside, Esc closes, the page behind is inert. In the gallery it is drawn inline instead.
  let { title, open = true, onclose, children, actions }: { title: string; open?: boolean; onclose?: () => void; children: import('svelte').Snippet; actions?: import('svelte').Snippet } = $props();
  const inline = getContext<boolean | undefined>('dialog-inline') === true;
  let el: HTMLDialogElement | undefined = $state();
  $effect(() => { if (!el || inline) return; if (open && !el.open) el.showModal(); if (!open && el.open) el.close(); });
</script>
{#if inline}
  <div class="dialog-inline" role="group" aria-label={title}>
    <h2 style="margin-top:0">{title}</h2><div class="stack">{@render children()}</div>
    {#if actions}<div class="row" style="margin-top:16px; justify-content:flex-end">{@render actions()}</div>{/if}
  </div>
{:else}
  <dialog bind:this={el} aria-labelledby="dlg-title" oncancel={(e) => { e.preventDefault(); onclose?.(); }}>
    <h2 id="dlg-title" style="margin-top:0">{title}</h2>
    <div class="stack">{@render children()}</div>
    {#if actions}<div class="row" style="margin-top:16px; justify-content:flex-end">{@render actions()}</div>{/if}
  </dialog>
{/if}
