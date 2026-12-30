<script lang="ts">
	import { onMount } from 'svelte';
	import { getCurrentWindow } from '@tauri-apps/api/window';
	import { listen } from '@tauri-apps/api/event';
	import {
		Check,
		Palette,
		RotateCcw,
		Search,
		SlidersHorizontal,
		Terminal,
		Type,
		X
	} from '@lucide/svelte';
	import { getTheme, themes, withAlpha } from '$lib/themes';
	import { FONT_OPTIONS, settingsStore } from '$lib/stores/settings.svelte';

	type SettingsTab = 'appearance' | 'terminal';

	let tab = $state<SettingsTab>('appearance');
	let themeQuery = $state('');

	const settings = $derived(settingsStore.settings);
	const theme = $derived(getTheme(settings.themeId));
	const filteredThemes = $derived(
		themes.filter((item) => {
			const needle = themeQuery.trim().toLowerCase();
			if (!needle) return true;
			return `${item.name} ${item.description}`.toLowerCase().includes(needle);
		})
	);
	const terminalBg = $derived(
		withAlpha(String(theme.terminal.background ?? theme.ui.bg), settings.opacity)
	);

	onMount(() => {
		let unlisten: (() => void) | undefined;
		listen<string>('terax:settings-tab', (event) => {
			if (event.payload === 'terminal' || event.payload === 'appearance') {
				tab = event.payload;
			}
		})
			.then((fn) => {
				unlisten = fn;
			})
			.catch(() => {});
		return () => unlisten?.();
	});

	function closeSettings() {
		getCurrentWindow()
			.close()
			.catch(() => {});
	}
</script>

<div class="settings-shell flex h-screen w-screen flex-col overflow-hidden text-[var(--gt-fg)]">
	<header
		class="flex h-12 shrink-0 items-center justify-between border-b border-[var(--gt-border)] bg-[var(--gt-panel)] px-4 select-none"
		data-tauri-drag-region
	>
		<div class="flex items-center gap-2.5" data-tauri-drag-region>
			<div
				class="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]"
			>
				<SlidersHorizontal size={15} />
			</div>
			<div data-tauri-drag-region>
				<h1 class="text-sm font-semibold tracking-tight">Settings</h1>
				<p class="text-[10px] text-[var(--gt-muted)]">Gibterm preferences</p>
			</div>
		</div>
		<div class="flex items-center gap-3">
			<span class="flex items-center gap-1.5 text-[11px] text-[var(--gt-muted)]">
				<span
					class="h-1.5 w-1.5 rounded-full"
					class:bg-[var(--gt-accent)]={!settingsStore.saving}
					class:bg-[var(--gt-muted)]={settingsStore.saving}
				></span>
				{settingsStore.saving ? 'Saving…' : 'Saved'}
			</span>
			<button
				class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-danger-soft)] hover:text-[var(--gt-danger)]"
				title="Close settings"
				onclick={closeSettings}
			>
				<X size={15} />
			</button>
		</div>
	</header>

	<div class="flex min-h-0 flex-1 overflow-hidden">
		<aside
			class="flex w-48 shrink-0 flex-col justify-between border-r border-[var(--gt-border)] bg-[var(--gt-sidebar)] p-3"
		>
			<nav class="flex flex-col gap-1">
				<button
					class="flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-xs font-medium transition-colors {tab ===
					'appearance'
						? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
						: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
					onclick={() => (tab = 'appearance')}
				>
					<Palette size={15} />
					Appearance
				</button>
				<button
					class="flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-xs font-medium transition-colors {tab ===
					'terminal'
						? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
						: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
					onclick={() => (tab = 'terminal')}
				>
					<Terminal size={15} />
					Terminal
				</button>
			</nav>

			<button
				class="flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-xs font-medium text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				onclick={() => settingsStore.reset()}
			>
				<RotateCcw size={14} />
				Reset defaults
			</button>
		</aside>

		<main class="flex min-w-0 flex-1 gap-6 overflow-y-auto p-6">
			<div class="min-w-0 flex-1 space-y-7">
				{#if tab === 'appearance'}
					<section class="space-y-3">
						<div class="flex flex-wrap items-end justify-between gap-3">
							<div>
								<h2 class="text-xs font-semibold tracking-[0.14em] text-[var(--gt-fg)] uppercase">
									Theme
								</h2>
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
											<div
												class="flex w-1/3 flex-col gap-1 p-1.5"
												style="background: {item.ui.sidebar}"
											>
												<span class="h-1 w-3/4 rounded-full" style="background: {item.ui.muted}"
												></span>
												<span class="h-1 w-1/2 rounded-full" style="background: {item.ui.muted}"
												></span>
											</div>
											<div class="flex flex-1 items-center justify-between p-2">
												<div class="space-y-1">
													<span
														class="block h-1.5 w-8 rounded-full"
														style="background: {item.ui.fg}"
													></span>
													<span
														class="block h-1.5 w-5 rounded-full"
														style="background: {item.terminal.green}"
													></span>
												</div>
												<span class="h-4 w-4 rounded-md" style="background: {item.ui.accent}"
												></span>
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

						<div
							class="space-y-4 rounded-xl border border-[var(--gt-border)] bg-[var(--gt-panel)] p-4"
						>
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
									oninput={(e) =>
										settingsStore.update({ lineHeight: Number(e.currentTarget.value) })}
									class="w-full cursor-pointer"
								/>
							</div>
						</div>
					</section>
				{:else}
					<section class="space-y-3">
						<div>
							<h2 class="text-xs font-semibold tracking-[0.14em] uppercase">
								Transparency &amp; cursor
							</h2>
							<p class="mt-1 text-[11px] text-[var(--gt-muted)]">
								Tune how the terminal blends with the window backdrop.
							</p>
						</div>

						<div
							class="space-y-4 rounded-xl border border-[var(--gt-border)] bg-[var(--gt-panel)] p-4"
						>
							<div class="space-y-2">
								<div class="flex items-center justify-between">
									<label for="opacity" class="text-[11px] font-medium text-[var(--gt-muted)]">
										Terminal opacity
									</label>
									<span
										class="rounded-md bg-[var(--gt-elevated)] px-2 py-0.5 text-[10px] text-[var(--gt-fg)]"
									>
										{Math.round(settings.opacity * 100)}%
									</span>
								</div>
								<input
									id="opacity"
									type="range"
									min="0.2"
									max="1"
									step="0.05"
									value={settings.opacity}
									oninput={(e) => settingsStore.update({ opacity: Number(e.currentTarget.value) })}
									class="w-full cursor-pointer"
								/>
								<p class="text-[10px] text-[var(--gt-subtle)]">
									Lower values make the terminal background more transparent.
								</p>
							</div>

							<div class="flex items-center justify-between gap-4">
								<div>
									<p class="text-[11px] font-medium text-[var(--gt-muted)]">Cursor blinking</p>
									<p class="text-[10px] text-[var(--gt-subtle)]">Blink the terminal cursor.</p>
								</div>
								<button
									role="switch"
									aria-label="Cursor blinking"
									aria-checked={settings.cursorBlink}
									class="relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors {settings.cursorBlink
										? 'bg-[var(--gt-accent)]'
										: 'bg-[var(--gt-border-strong)]'}"
									onclick={() => settingsStore.update({ cursorBlink: !settings.cursorBlink })}
								>
									<span
										class="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform {settings.cursorBlink
											? 'translate-x-[18px]'
											: 'translate-x-0.5'}"
									></span>
								</button>
							</div>

							<div class="space-y-1.5">
								<label for="scrollback" class="text-[11px] font-medium text-[var(--gt-muted)]">
									Scrollback lines
								</label>
								<input
									id="scrollback"
									type="number"
									min="500"
									max="200000"
									step="500"
									value={settings.scrollback}
									oninput={(e) =>
										settingsStore.update({ scrollback: Number(e.currentTarget.value) })}
									class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors focus:border-[var(--gt-accent-border)]"
								/>
							</div>
						</div>
					</section>
				{/if}
			</div>

			<aside class="hidden w-72 shrink-0 xl:block">
				<div class="sticky top-0 space-y-3">
					<p class="text-[10px] font-semibold tracking-[0.14em] text-[var(--gt-muted)] uppercase">
						Live preview
					</p>
					<div
						class="overflow-hidden rounded-xl border border-[var(--gt-border)] shadow-2xl"
						style="background: radial-gradient(circle at 15% 0%, {withAlpha(
							theme.ui.accent,
							0.22
						)}, transparent 55%), {theme.ui.bg}"
					>
						<div
							class="flex items-center gap-1.5 border-b border-[var(--gt-border)] bg-[var(--gt-panel)] px-3 py-2"
						>
							<span class="h-2 w-2 rounded-full" style="background: {theme.ui.danger}"></span>
							<span class="h-2 w-2 rounded-full" style="background: {theme.terminal.yellow}"></span>
							<span class="h-2 w-2 rounded-full" style="background: {theme.terminal.green}"></span>
							<span class="ml-2 text-[10px] text-[var(--gt-muted)]">preview — zsh</span>
						</div>
						<div
							class="space-y-1 p-3"
							style="background: {terminalBg}; font-family: {settings.fontFamily}; font-size: {Math.min(
								settings.fontSize,
								16
							)}px; line-height: {settings.lineHeight}"
						>
							<p style="color: {theme.terminal.green}">➜ ~/projects</p>
							<p style="color: {theme.terminal.foreground}">❯ git status</p>
							<p style="color: {theme.terminal.yellow}">On branch main</p>
							<p style="color: {theme.terminal.green}">modified: src/app.ts</p>
							<p style="color: {theme.terminal.blue}">new file: settings.json</p>
							<p style="color: {theme.terminal.foreground}">
								❯ <span style="color: {theme.terminal.cyan}">echo</span> "hello gibterm"
							</p>
							<p style="color: {theme.terminal.magenta}">hello gibterm</p>
							<p style="color: {theme.terminal.foreground}">
								❯ <span style="background: {theme.ui.accent}; color: {theme.ui.accentFg}"> </span>
							</p>
						</div>
					</div>
					<p class="text-[10px] leading-relaxed text-[var(--gt-subtle)]">
						Settings are saved automatically to the app store and applied to open terminals.
					</p>
				</div>
			</aside>
		</main>
	</div>
</div>

<style>
	.settings-shell {
		background:
			radial-gradient(circle at 15% 0%, var(--gt-accent-soft), transparent 45%), var(--gt-bg);
	}
</style>
