<script lang="ts">
	import { Check, FolderOpen, Search, Type } from '@lucide/svelte';
	import { themes } from '$lib/themes';
	import { FONT_OPTIONS, settingsStore } from '$lib/stores/settings.svelte';

	let themeQuery = $state('');
	const settings = $derived(settingsStore.settings);
	const filteredThemes = $derived(
		themes.filter((item) => {
			const needle = themeQuery.trim().toLowerCase();
			if (!needle) return true;
			return `${item.name} ${item.description}`.toLowerCase().includes(needle);
		})
	);
</script>

<section class="space-y-3">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h2 class="text-xs font-semibold tracking-[0.14em] text-[var(--gt-fg)] uppercase">Theme</h2>
			<p class="mt-1 text-[11px] text-[var(--gt-muted)]">
				Color palette for the interface and terminal.
			</p>
		</div>
		<div class="relative w-48">
			<Search
				size={13}
				class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--gt-subtle)]"
			/>
			<input
				bind:value={themeQuery}
				type="search"
				placeholder="Filter themes…"
				spellcheck="false"
				autocomplete="off"
				class="h-8 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-panel)] pr-3 pl-8 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
			/>
		</div>
	</div>
	{#if filteredThemes.length === 0}
		<div
			class="rounded-xl border border-dashed border-[var(--gt-border-strong)] px-4 py-8 text-center text-[11px] text-[var(--gt-muted)]"
		>
			No themes match “{themeQuery.trim()}”.
		</div>
	{:else}
		<div class="grid grid-cols-2 gap-2.5">
			{#each filteredThemes as item (item.id)}
				{@const selected = item.id === settings.themeId}
				<button
					class="group relative cursor-pointer overflow-hidden rounded-xl border p-3 text-left transition-all {selected
						? 'border-[var(--gt-accent-border)] bg-[var(--gt-accent-soft)] shadow-[0_0_0_1px_var(--gt-accent-border)]'
						: 'border-[var(--gt-border)] bg-[var(--gt-panel)] hover:border-[var(--gt-border-strong)] hover:bg-[var(--gt-elevated)]'}"
					onclick={() => settingsStore.update({ themeId: item.id })}
				>
					<div
						class="mb-2.5 flex h-12 overflow-hidden rounded-lg border border-black/20"
						style="background: {item.ui.bg}"
					>
						<div class="flex w-1/3 flex-col gap-1 p-1.5" style="background: {item.ui.sidebar}">
							<span class="h-1 w-3/4 rounded-full" style="background: {item.ui.muted}"></span>
							<span class="h-1 w-1/2 rounded-full" style="background: {item.ui.muted}"></span>
						</div>
						<div class="flex flex-1 items-center justify-between p-2">
							<div class="space-y-1">
								<span class="block h-1.5 w-8 rounded-full" style="background: {item.ui.fg}"></span>
								<span class="block h-1.5 w-5 rounded-full" style="background: {item.terminal.green}"
								></span>
							</div>
							<span class="h-4 w-4 rounded-md" style="background: {item.ui.accent}"></span>
						</div>
					</div>
					<div class="mb-2 flex items-center gap-1">
						{#each [item.terminal.black, item.terminal.red, item.terminal.green, item.terminal.yellow, item.terminal.blue, item.terminal.magenta, item.terminal.cyan, item.terminal.white] as color, index (index)}
							<span
								class="h-2.5 w-2.5 rounded-full border border-black/20"
								style="background: {color}"
							></span>
						{/each}
					</div>
					<div class="flex items-start justify-between gap-2">
						<div class="min-w-0">
							<p class="truncate text-xs font-semibold">{item.name}</p>
							<p class="mt-0.5 truncate text-[10px] text-[var(--gt-muted)]">
								{item.description}
							</p>
						</div>
						{#if selected}
							<span
								class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--gt-accent)] text-[var(--gt-accent-fg)]"
							>
								<Check size={10} strokeWidth={3} />
							</span>
						{/if}
					</div>
				</button>
			{/each}
		</div>
	{/if}
</section>

<section class="space-y-3">
	<div class="flex items-center gap-2">
		<Type size={14} class="text-[var(--gt-accent)]" />
		<h2 class="text-xs font-semibold tracking-[0.14em] uppercase">Typography</h2>
	</div>

	<div class="space-y-4 rounded-xl border border-[var(--gt-border)] bg-[var(--gt-panel)] p-4">
		<div class="space-y-1.5">
			<label for="font-family" class="text-[11px] font-medium text-[var(--gt-muted)]">
				Font family
			</label>
			<input
				id="font-family"
				type="text"
				list="font-options"
				value={settings.fontFamily}
				oninput={(e) => settingsStore.update({ fontFamily: e.currentTarget.value })}
				placeholder="'JetBrains Mono', monospace"
				class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
			/>
			<datalist id="font-options">
				{#each FONT_OPTIONS as font (font)}
					<option value={font}></option>
				{/each}
			</datalist>
			<p class="text-[10px] text-[var(--gt-subtle)]">
				Use any font installed on your system, with a monospace fallback.
			</p>
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between">
				<label for="font-size" class="text-[11px] font-medium text-[var(--gt-muted)]">
					Font size
				</label>
				<span
					class="rounded-md bg-[var(--gt-elevated)] px-2 py-0.5 text-[10px] text-[var(--gt-fg)]"
				>
					{settings.fontSize}px
				</span>
			</div>
			<input
				id="font-size"
				type="range"
				min="9"
				max="28"
				step="1"
				value={settings.fontSize}
				oninput={(e) => settingsStore.update({ fontSize: Number(e.currentTarget.value) })}
				class="w-full cursor-pointer"
			/>
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between">
				<label for="line-height" class="text-[11px] font-medium text-[var(--gt-muted)]">
					Line height
				</label>
				<span
					class="rounded-md bg-[var(--gt-elevated)] px-2 py-0.5 text-[10px] text-[var(--gt-fg)]"
				>
					{settings.lineHeight.toFixed(2)}
				</span>
			</div>
			<input
				id="line-height"
				type="range"
				min="1"
				max="2"
				step="0.05"
				value={settings.lineHeight}
				oninput={(e) => settingsStore.update({ lineHeight: Number(e.currentTarget.value) })}
				class="w-full cursor-pointer"
			/>
		</div>
	</div>
</section>

<section class="space-y-3">
	<div class="flex items-center gap-2">
		<FolderOpen size={14} class="text-[var(--gt-accent)]" />
		<h2 class="text-xs font-semibold tracking-[0.14em] uppercase">File explorer icons</h2>
	</div>

	<div
		class="flex items-center justify-between gap-4 rounded-xl border border-[var(--gt-border)] bg-[var(--gt-panel)] p-4"
	>
		<div>
			<p class="text-[11px] font-medium text-[var(--gt-muted)]">Icon style</p>
			<p class="text-[10px] text-[var(--gt-subtle)]">
				Use built-in file icons or Nerd Font glyphs.
			</p>
		</div>
		<div class="flex shrink-0 rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] p-0.5">
			<button
				type="button"
				class="h-7 cursor-pointer rounded-md px-2.5 text-[10px] font-medium transition-colors {settings.fileIconStyle ===
				'lucide'
					? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
					: 'text-[var(--gt-muted)] hover:text-[var(--gt-fg)]'}"
				aria-pressed={settings.fileIconStyle === 'lucide'}
				onclick={() => settingsStore.update({ fileIconStyle: 'lucide' })}
			>
				Icons
			</button>
			<button
				type="button"
				class="h-7 cursor-pointer rounded-md px-2.5 text-[10px] font-medium transition-colors {settings.fileIconStyle ===
				'nerd'
					? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
					: 'text-[var(--gt-muted)] hover:text-[var(--gt-fg)]'}"
				aria-pressed={settings.fileIconStyle === 'nerd'}
				onclick={() => settingsStore.update({ fileIconStyle: 'nerd' })}
			>
				Nerd Font
			</button>
		</div>
	</div>
</section>
