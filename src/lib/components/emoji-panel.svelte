<script lang="ts">
	import { tick } from 'svelte';
	import { Search, Smile, X } from '@lucide/svelte';
	import { EMOJI_CATEGORIES, EMOJIS, type EmojiCategory } from '$lib/emoji';

	type CategoryFilter = 'all' | EmojiCategory;

	const categoryFilters: { id: CategoryFilter; label: string }[] = [
		{ id: 'all', label: 'All' },
		...EMOJI_CATEGORIES
	];

	let {
		open = $bindable(false),
		onSelect,
		onClose
	}: {
		open: boolean;
		onSelect?: (emoji: string) => void;
		onClose?: () => void;
	} = $props();

	let query = $state('');
	let category = $state<CategoryFilter>('all');
	let searchRef = $state<HTMLInputElement>();

	const filtered = $derived.by(() => {
		const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
		return EMOJIS.filter((emoji) => {
			if (category !== 'all' && emoji.category !== category) return false;
			return tokens.every((token) => emoji.search.includes(token));
		});
	});

	$effect(() => {
		if (!open) return;
		query = '';
		category = 'all';
		tick().then(() => searchRef?.focus());
	});

	function close() {
		if (!open) return;
		open = false;
		onClose?.();
	}

	function choose(emoji: string) {
		onSelect?.(emoji);
		close();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
			return;
		}
		if (event.key === 'Enter' && event.target === searchRef && filtered[0]) {
			event.preventDefault();
			choose(filtered[0].char);
		}
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[70] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-[2px]"
		role="dialog"
		aria-modal="true"
		aria-label="Emoji picker"
		tabindex="-1"
		onkeydown={handleKeydown}
		onclick={(event) => {
			if (event.target === event.currentTarget) close();
		}}
	>
		<div
			class="flex max-h-[min(560px,78vh)] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] shadow-2xl"
		>
			<div class="flex shrink-0 items-center gap-2.5 border-b border-[var(--gt-border)] px-3.5">
				<Smile size={16} class="shrink-0 text-[var(--gt-accent)]" />
				<input
					bind:this={searchRef}
					bind:value={query}
					type="text"
					placeholder="Search emojis…"
					aria-label="Search emojis"
					spellcheck="false"
					autocomplete="off"
					class="h-11 min-w-0 flex-1 bg-transparent text-sm text-[var(--gt-fg)] outline-none placeholder:text-[var(--gt-subtle)]"
				/>
				<button
					type="button"
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close"
					aria-label="Close emoji picker"
					onclick={close}
				>
					<X size={13} />
				</button>
			</div>

			<div
				class="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--gt-border)] px-3 py-2 [&::-webkit-scrollbar]:hidden"
			>
				{#each categoryFilters as item (item.id)}
					<button
						type="button"
						class="shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-medium transition-colors {category ===
						item.id
							? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
							: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
						aria-pressed={category === item.id}
						onclick={() => (category = item.id)}
					>
						{item.label}
					</button>
				{/each}
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto p-3">
				{#if filtered.length === 0}
					<div
						class="rounded-xl border border-dashed border-[var(--gt-border-strong)] px-4 py-10 text-center text-[11px] text-[var(--gt-muted)]"
					>
						No emojis match “{query.trim()}”.
					</div>
				{:else}
					<div class="grid grid-cols-8 gap-1 sm:grid-cols-10">
						{#each filtered as emoji (emoji.char)}
							<button
								type="button"
								class="flex aspect-square cursor-pointer items-center justify-center rounded-lg text-xl transition-colors hover:bg-[var(--gt-elevated)] focus-visible:bg-[var(--gt-elevated)]"
								title={emoji.name}
								aria-label={emoji.name}
								onclick={() => choose(emoji.char)}
							>
								{emoji.char}
							</button>
						{/each}
					</div>
				{/if}
			</div>

			<div
				class="flex shrink-0 items-center justify-between border-t border-[var(--gt-border)] bg-[var(--gt-sidebar)] px-4 py-2 text-[10px] text-[var(--gt-subtle)]"
			>
				<span>{filtered.length} {filtered.length === 1 ? 'emoji' : 'emojis'}</span>
				<span>Click to insert · Enter for first match · Esc to close</span>
			</div>
		</div>
	</div>
{/if}
