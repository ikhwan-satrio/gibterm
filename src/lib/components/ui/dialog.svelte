<script lang="ts">
	import { X, Trash2 } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		open = $bindable(false),
		title,
		description,
		confirmLabel = 'Delete',
		destructive = false,
		onconfirm,
		children
	}: {
		open: boolean;
		title: string;
		description: string;
		confirmLabel?: string;
		destructive?: boolean;
		onconfirm: () => void;
		children?: Snippet;
	} = $props();

	function handleConfirm() {
		onconfirm();
		open = false;
	}

	function handleCancel() {
		open = false;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') handleCancel();
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px]"
		onkeydown={handleKeydown}
		onclick={handleCancel}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="mx-4 w-full max-w-sm overflow-hidden rounded-xl border border-[var(--gt-border)] bg-[var(--gt-panel)] shadow-2xl"
			onclick={(e) => e.stopPropagation()}
			onkeydown={() => {}}
		>
			<div class="flex items-start gap-3 p-5 pb-3">
				{#if destructive}
					<div
						class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--gt-danger-soft)]"
					>
						<Trash2 size={18} class="text-[var(--gt-danger)]" />
					</div>
				{/if}
				<div class="min-w-0 flex-1">
					<h3 class="text-sm font-semibold text-[var(--gt-fg)]">{title}</h3>
					<p class="mt-1 text-xs text-[var(--gt-muted)]">{description}</p>
				</div>
				<button
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					onclick={handleCancel}
				>
					<X size={14} />
				</button>
			</div>

			{#if children}
				<div class="px-5 pb-3">
					{@render children()}
				</div>
			{/if}

			<div
				class="flex items-center justify-end gap-2 border-t border-[var(--gt-border)] bg-[var(--gt-sidebar)] px-5 py-3"
			>
				<button
					class="h-8 cursor-pointer rounded-lg px-3 text-xs font-medium text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					onclick={handleCancel}
				>
					Cancel
				</button>
				<button
					class="h-8 cursor-pointer rounded-lg px-3 text-xs font-medium transition-colors {destructive
						? 'bg-[var(--gt-danger)] text-white hover:opacity-90'
						: 'bg-[var(--gt-accent)] text-[var(--gt-accent-fg)] hover:opacity-90'}"
					onclick={handleConfirm}
				>
					{confirmLabel}
				</button>
			</div>
		</div>
	</div>
{/if}
