<script lang="ts">
	import { tick } from 'svelte';
	import { ChevronDown, ChevronUp, Search, X } from '@lucide/svelte';
	import { useTerminal } from '$lib/composables/terminal.svelte';
	import type { PtyCommand } from '$lib/composables/pty';
	import { registerTerminal } from '$lib/stores/terminal-registry';
	import { tabStore } from '$lib/stores/tabs.svelte';

	let {
		paneId,
		cwd,
		command,
		active = false,
		visible = true,
		onCwdChange
	}: {
		paneId: string;
		cwd?: string;
		command?: PtyCommand | null;
		active?: boolean;
		visible?: boolean;
		onCwdChange?: (cwd: string) => void;
	} = $props();

	let containerRef = $state<HTMLDivElement>();
	let searchInputRef = $state<HTMLInputElement>();

	const controller = useTerminal(() => containerRef, {
		// svelte-ignore state_referenced_locally
		cwd: cwd && cwd !== '~' ? cwd : undefined,
		// svelte-ignore state_referenced_locally
		command,
		isActive: () => active,
		isVisible: () => visible,
		onCwdChange: (cwd) => {
			tabStore.updatePaneCwd(paneId, cwd);
			onCwdChange?.(cwd);
		},
		onExit: (code) => {
			if (code !== 0) return;
			const pane = tabStore.findPane(paneId);
			if (pane?.closeOnExit) tabStore.closePane(paneId);
		}
	});

	$effect(() => registerTerminal(paneId, controller));

	$effect(() => {
		const open = controller.ui.searchOpen;
		const token = controller.ui.searchFocusToken;
		if (!open || token === 0) return;
		tick().then(() => {
			if (controller.ui.searchOpen) {
				searchInputRef?.focus();
				searchInputRef?.select();
			}
		});
	});

	function handleSearchKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			controller.closeSearch();
		} else if (event.key === 'Enter') {
			event.preventDefault();
			if (event.shiftKey) controller.findPrevious();
			else controller.findNext();
		}
	}
</script>

<div class="relative h-full w-full">
	<div class="terminal-surface h-full w-full" bind:this={containerRef}></div>

	{#if controller.ui.searchOpen}
		<div
			class="absolute right-3 top-3 z-20 flex max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-lg border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] px-1.5 py-1 shadow-xl"
		>
			<Search size={13} class="shrink-0 text-[var(--gt-subtle)]" />
			<input
				bind:this={searchInputRef}
				value={controller.ui.searchQuery}
				oninput={(event) => controller.setSearchQuery(event.currentTarget.value)}
				onkeydown={handleSearchKeydown}
				type="text"
				placeholder="Find in terminal…"
				spellcheck="false"
				autocomplete="off"
				class="h-7 w-48 min-w-0 bg-transparent text-xs text-[var(--gt-fg)] outline-none placeholder:text-[var(--gt-subtle)]"
			/>
			{#if controller.ui.searchQuery}
				<span class="shrink-0 whitespace-nowrap text-[10px] tabular-nums text-[var(--gt-muted)]">
					{#if controller.ui.searchResultCount > 0}
						{controller.ui.searchResultIndex >= 0
							? `${controller.ui.searchResultIndex + 1}/${controller.ui.searchResultCount}`
							: controller.ui.searchResultCount}
					{:else}
						No results
					{/if}
				</span>
			{/if}
			<button
				type="button"
				class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="Previous match (Shift+Enter)"
				aria-label="Previous match"
				onmousedown={(event) => event.preventDefault()}
				onclick={() => controller.findPrevious()}
			>
				<ChevronUp size={14} />
			</button>
			<button
				type="button"
				class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="Next match (Enter)"
				aria-label="Next match"
				onmousedown={(event) => event.preventDefault()}
				onclick={() => controller.findNext()}
			>
				<ChevronDown size={14} />
			</button>
			<button
				type="button"
				class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[10px] font-semibold transition-colors {controller
					.ui.searchCaseSensitive
					? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
					: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
				title="Match case"
				aria-label="Match case"
				aria-pressed={controller.ui.searchCaseSensitive}
				onmousedown={(event) => event.preventDefault()}
				onclick={() => controller.toggleSearchCase()}
			>
				Aa
			</button>
			<button
				type="button"
				class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[10px] font-semibold transition-colors {controller
					.ui.searchRegex
					? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
					: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
				title="Use regular expression"
				aria-label="Use regular expression"
				aria-pressed={controller.ui.searchRegex}
				onmousedown={(event) => event.preventDefault()}
				onclick={() => controller.toggleSearchRegex()}
			>
				.*
			</button>
			<button
				type="button"
				class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="Close search (Esc)"
				aria-label="Close search"
				onmousedown={(event) => event.preventDefault()}
				onclick={() => controller.closeSearch()}
			>
				<X size={14} />
			</button>
		</div>
	{/if}

	{#if controller.ui.visualMode}
		<div
			class="pointer-events-none absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] px-3 py-1.5 text-[10px] text-[var(--gt-muted)] shadow-xl"
		>
			<span class="font-semibold text-[var(--gt-accent)]">
				{controller.ui.visualMode === 'line' ? 'VISUAL LINE' : 'VISUAL'}
			</span>
			<span class="text-[var(--gt-subtle)]">·</span>
			<span>{controller.ui.visualMode === 'line' ? 'j/k lines' : 'h/j/k/l move'}</span>
			<span>v/V mode</span>
			<span>y/↵ copy</span>
			<span>esc cancel</span>
		</div>
	{/if}

	{#if controller.ui.copied}
		<div
			class="pointer-events-none absolute bottom-3 right-3 z-20 rounded-md border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] px-2.5 py-1 text-[10px] text-[var(--gt-fg)] shadow-xl"
		>
			Copied to clipboard
		</div>
	{/if}
</div>
