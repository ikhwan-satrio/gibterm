<script lang="ts">
	import { tick } from 'svelte';
	import { Keyboard, Search, X } from '@lucide/svelte';
	import { getKeybindGroups } from '$lib/@services/keybinds';

	let {
		open = $bindable(false),
		onClose
	}: {
		open: boolean;
		onClose?: () => void;
	} = $props();

	const groups = getKeybindGroups();
	let query = $state('');
	let searchRef = $state<HTMLInputElement>();

	const filtered = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		return groups
			.map((group) => ({
				...group,
				items: group.items.filter((item) => {
					if (!needle) return true;
					return [item.label, item.note, ...item.keys]
						.filter(Boolean)
						.join(' ')
						.toLowerCase()
						.includes(needle);
				})
			}))
			.filter((group) => group.items.length > 0);
	});

	const total = $derived(filtered.reduce((count, group) => count + group.items.length, 0));

	$effect(() => {
		if (!open) return;
		query = '';
		tick().then(() => searchRef?.focus());
	});

	function close() {
		if (!open) return;
		open = false;
		onClose?.();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 px-4 backdrop-blur-[2px]"
		role="dialog"
		aria-modal="true"
		aria-label="Keyboard shortcuts"
		tabindex="-1"
		onkeydown={handleKeydown}
		onclick={(event) => {
			if (event.target === event.currentTarget) close();
		}}
	>
		<div
			class="flex h-[min(680px,86vh)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] shadow-2xl"
		>
			<div class="flex items-start gap-3 border-b border-[var(--gt-border)] px-5 py-4">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--gt-accent-soft)]"
				>
					<Keyboard size={18} class="text-[var(--gt-accent)]" />
				</div>
				<div class="min-w-0 flex-1">
					<h2 class="text-sm font-semibold text-[var(--gt-fg)]">Keyboard Shortcuts</h2>
					<p class="mt-1 text-xs text-[var(--gt-muted)]">
						Quick reference for navigation, panes, and terminal modes.
					</p>
				</div>
				<button
					type="button"
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close"
					aria-label="Close keyboard shortcuts"
					onclick={close}
				>
					<X size={14} />
				</button>
			</div>

			<div class="border-b border-[var(--gt-border)] px-5 py-3">
				<div class="relative">
					<Search
						size={13}
						class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--gt-subtle)]"
					/>
					<input
						bind:this={searchRef}
						bind:value={query}
						type="search"
						placeholder="Search shortcuts…"
						spellcheck="false"
						autocomplete="off"
						class="h-8 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] pr-3 pl-8 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
					/>
				</div>
			</div>

			<div class="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
				{#if filtered.length === 0}
					<div
						class="rounded-xl border border-dashed border-[var(--gt-border-strong)] px-4 py-8 text-center text-[11px] text-[var(--gt-muted)]"
					>
						No shortcuts match “{query.trim()}”.
					</div>
				{:else}
					{#each filtered as group (group.title)}
						<section class="space-y-2">
							<h3
								class="text-[10px] font-semibold tracking-[0.14em] text-[var(--gt-muted)] uppercase"
							>
								{group.title}
							</h3>
							<div class="grid gap-1.5 sm:grid-cols-2">
								{#each group.items as item (item.label)}
									<div
										class="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)]/60 px-3 py-2"
									>
										<div class="min-w-0">
											<p class="text-[11px] text-[var(--gt-fg)]">{item.label}</p>
											{#if item.note}
												<p class="mt-0.5 text-[10px] text-[var(--gt-subtle)]">{item.note}</p>
											{/if}
										</div>
										<div class="flex shrink-0 flex-wrap items-center justify-end gap-1">
											{#each item.keys as key, index (index)}
												{#if index > 0}
													<span class="px-0.5 text-[10px] text-[var(--gt-subtle)]">/</span>
												{/if}
												<kbd
													class="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] px-1.5 font-sans text-[10px] font-medium text-[var(--gt-fg)] shadow-sm"
												>
													{key}
												</kbd>
											{/each}
										</div>
									</div>
								{/each}
							</div>
						</section>
					{/each}
				{/if}
			</div>

			<div
				class="flex items-center justify-between border-t border-[var(--gt-border)] bg-[var(--gt-sidebar)] px-5 py-2.5 text-[10px] text-[var(--gt-subtle)]"
			>
				<span>{total} {total === 1 ? 'shortcut' : 'shortcuts'}</span>
				<span class="flex items-center gap-1.5">
					<kbd
						class="inline-flex h-4.5 items-center justify-center rounded border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] px-1 font-sans text-[9px] text-[var(--gt-muted)]"
					>
						Esc
					</kbd>
					to close
				</span>
			</div>
		</div>
	</div>
{/if}
