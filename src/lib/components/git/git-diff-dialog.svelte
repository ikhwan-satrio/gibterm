<script lang="ts">
	import { FileText, Loader2, X } from '@lucide/svelte';

	let {
		open,
		title,
		subtitle,
		text,
		loading = false,
		isBinary = false,
		truncated = false,
		onClose
	}: {
		open: boolean;
		title: string;
		subtitle?: string;
		text: string;
		loading?: boolean;
		isBinary?: boolean;
		truncated?: boolean;
		onClose: () => void;
	} = $props();

	function handleKeydown(event: KeyboardEvent) {
		if (!open || event.key !== 'Escape') return;
		event.preventDefault();
		onClose();
	}

	function lineClass(line: string): string {
		if (
			line.startsWith('diff --git') ||
			line.startsWith('index ') ||
			line.startsWith('---') ||
			line.startsWith('+++')
		) {
			return 'text-[var(--gt-subtle)]';
		}
		if (line.startsWith('@@')) return 'text-[var(--gt-accent)]';
		if (line.startsWith('+')) return 'bg-[rgba(63,185,80,0.12)] text-[#3fb950]';
		if (line.startsWith('-')) return 'bg-[rgba(248,81,73,0.12)] text-[#f85149]';
		return 'text-[var(--gt-muted)]';
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div
		class="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
	>
		<button
			type="button"
			class="absolute inset-0 h-full w-full cursor-default"
			aria-label="Close diff"
			onclick={onClose}
		></button>
		<div
			class="relative flex h-[min(720px,88vh)] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] shadow-2xl"
			role="dialog"
			aria-modal="true"
			aria-label="Diff viewer"
		>
			<div class="flex items-start gap-3 border-b border-[var(--gt-border)] px-4 py-3">
				<FileText size={15} class="mt-0.5 shrink-0 text-[var(--gt-accent)]" />
				<div class="min-w-0 flex-1">
					<h2 class="truncate text-xs font-semibold text-[var(--gt-fg)]">{title}</h2>
					{#if subtitle}
						<p class="mt-0.5 truncate text-[10px] text-[var(--gt-muted)]">{subtitle}</p>
					{/if}
				</div>
				<button
					type="button"
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close"
					aria-label="Close diff"
					onclick={onClose}
				>
					<X size={14} />
				</button>
			</div>

			{#if truncated}
				<div
					class="border-b border-[var(--gt-border)] bg-[var(--gt-elevated)] px-4 py-1.5 text-[10px] text-[var(--gt-muted)]"
				>
					Diff too large — showing a truncated preview.
				</div>
			{/if}

			<div
				class="min-h-0 flex-1 overflow-auto bg-[var(--gt-bg)] p-3 font-mono text-[11px] leading-5"
			>
				{#if loading}
					<div class="flex items-center justify-center gap-2 py-10 text-xs text-[var(--gt-muted)]">
						<Loader2 size={14} class="animate-spin" />
						Loading diff…
					</div>
				{:else if isBinary}
					<div class="py-10 text-center text-xs text-[var(--gt-muted)]">
						Binary file — preview is not available.
					</div>
				{:else}
					{#each text.split('\n') as line, index (index)}
						<div class="w-max min-w-full whitespace-pre px-1 {lineClass(line)}">
							{line || ' '}
						</div>
					{/each}
				{/if}
			</div>
		</div>
	</div>
{/if}
