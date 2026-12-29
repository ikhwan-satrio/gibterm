<script lang="ts">
	import { X } from '@lucide/svelte';
	import { previewStore } from '$lib/stores/preview.svelte';

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && previewStore.isOpen) {
			e.preventDefault();
			previewStore.close();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if previewStore.isOpen}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm"
		role="dialog"
		aria-modal="true"
		aria-label="Image preview"
		tabindex="-1"
		onclick={previewStore.close}
		onkeydown={handleKeydown}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--gt-border)] bg-[var(--gt-panel)] shadow-2xl"
			onclick={(e) => e.stopPropagation()}
			onkeydown={() => {}}
		>
			<div
				class="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-[var(--gt-border)] px-3"
			>
				<span class="truncate text-xs font-medium text-[var(--gt-fg)]">{previewStore.name}</span>
				<button
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close preview"
					aria-label="Close preview"
					onclick={() => previewStore.close()}
				>
					<X size={14} />
				</button>
			</div>
			<div
				class="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[var(--gt-bg)] p-4"
			>
				{#if previewStore.error}
					<p class="max-w-md text-center text-xs text-[var(--gt-danger)]">{previewStore.error}</p>
				{:else if previewStore.url}
					<img
						src={previewStore.url}
						alt={previewStore.name}
						class="max-h-[calc(90vh-6rem)] max-w-full object-contain"
					/>
				{:else}
					<span class="text-xs text-[var(--gt-muted)]">Loading…</span>
				{/if}
			</div>
		</div>
	</div>
{/if}
