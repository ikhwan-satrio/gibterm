<script lang="ts">
	import { tick } from 'svelte';
	import { Search, X } from '@lucide/svelte';
	import type { PaletteCommand } from '$lib/stores/command-palette.svelte';

	let {
		open,
		commands,
		onClose
	}: {
		open: boolean;
		commands: PaletteCommand[];
		onClose: () => void;
	} = $props();

	let query = $state('');
	let selected = $state(0);
	let inputRef = $state<HTMLInputElement>();
	let listRef = $state<HTMLDivElement>();

	function score(label: string, haystack: string, needle: string): number {
		if (!needle) return 1;
		let score = 0;
		let pos = 0;
		let last = -1;
		for (const ch of needle) {
			const found = haystack.indexOf(ch, pos);
			if (found === -1) return 0;
			score += found === last + 1 ? 3 : 1;
			if (found === 0 || haystack[found - 1] === ' ' || haystack[found - 1] === ':') score += 2;
			last = found;
			pos = found + 1;
		}
		return score + Math.max(0, 10 - label.length / 8);
	}

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return commands;
		return commands
			.map((command) => {
				const label = command.label.toLowerCase();
				const category = (command.category ?? '').toLowerCase();
				const keywords = (command.keywords ?? '').toLowerCase();
				const best = Math.max(
					score(label, label, q) * 2,
					score(command.label, `${category} ${label}`, q),
					score(command.label, keywords, q)
				);
				return { command, best };
			})
			.filter((item) => item.best > 0)
			.sort((a, b) => b.best - a.best)
			.map((item) => item.command);
	});

	$effect(() => {
		if (open) {
			query = '';
			selected = 0;
			tick().then(() => inputRef?.focus());
		}
	});

	$effect(() => {
		if (!open) return;
		if (selected >= filtered.length) selected = Math.max(0, filtered.length - 1);
	});

	$effect(() => {
		if (!open) return;
		selected;
		filtered;
		listRef
			?.querySelector<HTMLElement>(`[data-index="${selected}"]`)
			?.scrollIntoView({ block: 'nearest' });
	});

	function run(command: PaletteCommand) {
		onClose();
		command.run();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onClose();
			return;
		}
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (filtered.length > 0) selected = (selected + 1) % filtered.length;
			return;
		}
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (filtered.length > 0) selected = (selected - 1 + filtered.length) % filtered.length;
			return;
		}
		if (event.key === 'Enter') {
			event.preventDefault();
			const command = filtered[selected];
			if (command) run(command);
		}
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-[2px]"
		role="dialog"
		aria-modal="true"
		aria-label="Command palette"
		tabindex="-1"
		onkeydown={handleKeydown}
		onclick={(event) => {
			if (event.target === event.currentTarget) onClose();
		}}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] shadow-2xl"
		>
			<div class="flex shrink-0 items-center gap-2.5 border-b border-[var(--gt-border)] px-3.5">
				<Search size={15} class="shrink-0 text-[var(--gt-muted)]" />
				<input
					bind:this={inputRef}
					bind:value={query}
					type="text"
					placeholder="Type a command…"
					spellcheck="false"
					autocomplete="off"
					class="h-11 min-w-0 flex-1 bg-transparent text-sm text-[var(--gt-fg)] outline-none placeholder:text-[var(--gt-subtle)]"
				/>
				<button
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close"
					aria-label="Close command palette"
					onclick={onClose}
				>
					<X size={13} />
				</button>
			</div>

			<div bind:this={listRef} class="min-h-0 flex-1 overflow-y-auto p-1.5">
				{#if filtered.length === 0}
					<p class="px-3 py-8 text-center text-xs text-[var(--gt-muted)]">No matching commands</p>
				{:else}
					{#each filtered as command, index (command.id)}
						{@const Icon = command.icon}
						<button
							data-index={index}
							class="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors {index ===
							selected
								? 'bg-[var(--gt-accent-soft)] text-[var(--gt-fg)]'
								: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
							onmouseenter={() => (selected = index)}
							onclick={() => run(command)}
						>
							<span
								class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--gt-border)] bg-[var(--gt-bg)] {index ===
								selected
									? 'text-[var(--gt-accent)]'
									: 'text-[var(--gt-subtle)]'}"
							>
								{#if Icon}
									<Icon size={13} />
								{/if}
							</span>
							<span class="min-w-0 flex-1 truncate">
								{#if command.category}
									<span class="text-[var(--gt-subtle)]">{command.category}: </span>
								{/if}
								{command.label}
							</span>
							{#if command.shortcut}
								<kbd
									class="shrink-0 rounded border border-[var(--gt-border)] bg-[var(--gt-bg)] px-1.5 py-0.5 text-[10px] text-[var(--gt-subtle)]"
								>
									{command.shortcut}
								</kbd>
							{/if}
						</button>
					{/each}
				{/if}
			</div>

			<div
				class="flex shrink-0 items-center gap-3 border-t border-[var(--gt-border)] bg-[var(--gt-sidebar)] px-3 py-1.5 text-[10px] text-[var(--gt-subtle)]"
			>
				<span><kbd class="text-[var(--gt-muted)]">↑↓</kbd> navigate</span>
				<span><kbd class="text-[var(--gt-muted)]">↵</kbd> select</span>
				<span><kbd class="text-[var(--gt-muted)]">esc</kbd> close</span>
			</div>
		</div>
	</div>
{/if}
