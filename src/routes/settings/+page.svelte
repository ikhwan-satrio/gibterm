<script lang="ts">
	import { onMount } from 'svelte';
	import { getCurrentWindow } from '@tauri-apps/api/window';
	import { listen } from '@tauri-apps/api/event';
	import { Palette, RotateCcw, SlidersHorizontal, Terminal, X } from '@lucide/svelte';
	import AppearanceSettings from '$lib/components/settings/appearance-settings.svelte';
	import SettingsPreview from '$lib/components/settings/settings-preview.svelte';
	import TerminalSettings from '$lib/components/settings/terminal-settings.svelte';
	import { settingsStore } from '$lib/stores/settings.svelte';

	type SettingsTab = 'appearance' | 'terminal';

	let tab = $state<SettingsTab>('appearance');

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
					<AppearanceSettings />
				{:else}
					<TerminalSettings />
				{/if}
			</div>
			<SettingsPreview />
		</main>
	</div>
</div>

<style>
	.settings-shell {
		background:
			radial-gradient(circle at 15% 0%, var(--gt-accent-soft), transparent 45%), var(--gt-bg);
	}
</style>
