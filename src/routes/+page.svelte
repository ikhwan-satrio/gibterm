<script lang="ts">
	import { onMount } from 'svelte';
	import { invoke } from '@tauri-apps/api/core';
	import Titlebar from '$lib/components/titlebar.svelte';
	import ShellTerminal from '$lib/components/shell-terminal.svelte';
	import FileTree from '$lib/components/file-tree.svelte';
	import ImagePreview from '$lib/components/image-preview.svelte';
	import CommandPalette from '$lib/components/command-palette.svelte';
	import SshDialog from '$lib/components/ssh-dialog.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
	import { cwdStore } from '$lib/stores/cwd.svelte';
	import { commandPaletteStore } from '$lib/stores/command-palette.svelte';
	import type { PaletteCommand } from '$lib/stores/command-palette.svelte';
	import { previewStore } from '$lib/stores/preview.svelte';
	import { terminalForTab } from '$lib/stores/terminal-registry';
	import { createHotkeys, getFormatForDisplay } from '@tanstack/svelte-hotkeys';
	import {
		ChevronLeft,
		ChevronRight,
		Highlighter,
		PanelLeft,
		Search,
		Server,
		Settings,
		Terminal,
		X
	} from '@lucide/svelte';

	let sidebarOpen = $state(true);
	let sshOpen = $state(false);
	let splashVisible = $state(true);
	let splashLeaving = $state(false);

	onMount(() => {
		let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
		let exitTimer: ReturnType<typeof setTimeout> | undefined;
		let removeTimer: ReturnType<typeof setTimeout> | undefined;
		let dismissed = false;

		const dismiss = () => {
			if (dismissed) return;
			dismissed = true;
			if (fallbackTimer) clearTimeout(fallbackTimer);
			exitTimer = setTimeout(() => {
				splashLeaving = true;
				removeTimer = setTimeout(() => {
					splashVisible = false;
				}, 380);
			}, 650);
		};

		window.addEventListener('gibterm:window-shown', dismiss, { once: true });
		fallbackTimer = setTimeout(dismiss, 1800);

		return () => {
			window.removeEventListener('gibterm:window-shown', dismiss);
			if (fallbackTimer) clearTimeout(fallbackTimer);
			if (exitTimer) clearTimeout(exitTimer);
			if (removeTimer) clearTimeout(removeTimer);
		};
	});

	const formatForDisplay = getFormatForDisplay();
	const shortcuts = {
		palette: formatForDisplay('Mod+Shift+P'),
		sidebar: formatForDisplay('Mod+B'),
		settings: formatForDisplay('Mod+,'),
		search: formatForDisplay('Mod+Shift+F'),
		visual: formatForDisplay('Mod+Shift+Space')
	};

	function activeTerminal() {
		const tab = tabStore.activeTab;
		return tab ? terminalForTab(tab.id) : undefined;
	}

	function modalOpen(): boolean {
		return sshOpen || commandPaletteStore.open || previewStore.isOpen;
	}

	function openSettings() {
		invoke('open_settings_window', { tab: null }).catch(console.error);
	}

	function handleCwdChange(cwd: string) {
		cwdStore.setCwd(cwd);
	}

	function openSsh(destination: string, port: number, identity: string) {
		const args: string[] = [];
		if (port !== 22) args.push('-p', String(port));
		if (identity) args.push('-i', identity);
		args.push(destination);
		tabStore.addTab({
			title: destination,
			kind: 'ssh',
			command: { program: 'ssh', args },
			closeOnExit: true
		});
	}

	const commands = $derived<PaletteCommand[]>([
		{
			id: 'new-terminal',
			label: 'New Terminal Tab',
			category: 'Terminal',
			keywords: 'shell bash create',
			icon: Terminal,
			run: () => tabStore.addTab()
		},
		{
			id: 'new-ssh',
			label: 'New SSH Connection',
			category: 'Terminal',
			keywords: 'remote server connect',
			icon: Server,
			run: () => (sshOpen = true)
		},
		{
			id: 'search-terminal',
			label: 'Search Terminal Output',
			category: 'Terminal',
			keywords: 'find text scrollback output',
			shortcut: shortcuts.search,
			icon: Search,
			run: () => activeTerminal()?.openSearch()
		},
		{
			id: 'visual-terminal',
			label: 'Visual Select Output',
			category: 'Terminal',
			keywords: 'copy select lines keyboard vim visual',
			shortcut: shortcuts.visual,
			icon: Highlighter,
			run: () => activeTerminal()?.enterVisual('line')
		},
		{
			id: 'toggle-sidebar',
			label: 'Toggle Sidebar',
			category: 'View',
			keywords: 'explorer panel files',
			shortcut: shortcuts.sidebar,
			icon: PanelLeft,
			run: () => (sidebarOpen = !sidebarOpen)
		},
		{
			id: 'open-settings',
			label: 'Open Settings',
			category: 'Preferences',
			keywords: 'preferences configuration',
			shortcut: shortcuts.settings,
			icon: Settings,
			run: openSettings
		},
		{
			id: 'next-tab',
			label: 'Next Tab',
			category: 'Tabs',
			keywords: 'cycle switch',
			icon: ChevronRight,
			run: () => tabStore.activateRelative(1)
		},
		{
			id: 'previous-tab',
			label: 'Previous Tab',
			category: 'Tabs',
			keywords: 'cycle switch',
			icon: ChevronLeft,
			run: () => tabStore.activateRelative(-1)
		},
		{
			id: 'close-tab',
			label: 'Close Current Tab',
			category: 'Tabs',
			keywords: 'exit kill',
			icon: X,
			run: () => tabStore.closeActiveTab()
		}
	]);

	createHotkeys([
		{
			hotkey: 'Mod+Shift+P',
			callback: () => commandPaletteStore.toggle(),
			options: () => ({ capture: true, stopPropagation: true, enabled: !sshOpen })
		},
		{
			hotkey: 'Mod+B',
			callback: () => (sidebarOpen = !sidebarOpen),
			options: { capture: true, stopPropagation: true }
		},
		{
			hotkey: 'Mod+,',
			callback: openSettings,
			options: { capture: true, stopPropagation: true }
		},
		{
			hotkey: 'Mod+Shift+F',
			callback: () => activeTerminal()?.openSearch(),
			options: () => ({ capture: true, stopPropagation: true, enabled: !modalOpen() })
		},
		{
			hotkey: 'Mod+Shift+Space',
			callback: () => activeTerminal()?.toggleVisual(),
			options: () => ({ capture: true, stopPropagation: true, enabled: !modalOpen() })
		}
	]);

	$effect(() => {
		const active = tabStore.activeTab;
		if (active && active.kind !== 'editor' && active.kind !== 'ssh') {
			cwdStore.setCwd(active.cwd);
		}
	});
</script>

<div class="app-shell flex h-screen w-screen flex-col overflow-hidden text-[var(--gt-fg)]">
	<Titlebar
		{sidebarOpen}
		onToggleSidebar={() => (sidebarOpen = !sidebarOpen)}
		onOpenSsh={() => (sshOpen = true)}
	/>

	<div class="flex min-h-0 flex-1 overflow-hidden">
		<div
			class="shrink-0 overflow-hidden transition-[width] duration-200 ease-out {sidebarOpen
				? 'w-60'
				: 'w-0'}"
		>
			<div class="h-full w-60">
				<FileTree />
			</div>
		</div>

		<main class="relative min-w-0 flex-1 overflow-hidden">
			<div class="terminal-backdrop pointer-events-none absolute inset-0"></div>
			{#each tabStore.tabs as tab (tab.id)}
				<div class="absolute inset-0" class:inactive={!tab.active}>
					<ShellTerminal
						tabId={tab.id}
						cwd={tab.cwd}
						command={tab.command}
						active={tab.active}
						onCwdChange={handleCwdChange}
					/>
				</div>
			{/each}
		</main>
	</div>

	<footer
		class="flex h-6 shrink-0 items-center justify-between border-t border-[var(--gt-border)] bg-[var(--gt-panel)] px-3 text-[10px] text-[var(--gt-muted)]"
	>
		<span class="truncate">{cwdStore.cwd}</span>
		<span class="flex items-center gap-3">
			<span>{tabStore.tabs.length} {tabStore.tabs.length === 1 ? 'tab' : 'tabs'}</span>
			<span class="text-[var(--gt-subtle)]">Gibterm</span>
		</span>
	</footer>
</div>

{#if splashVisible}
	<div
		class="splash-screen {splashLeaving ? 'splash-leaving' : ''}"
		role="status"
		aria-label="Opening Gibterm"
	>
		<img src="/gibterm-logo.png" alt="Gibterm" class="splash-logo" draggable="false" />
		<div class="splash-wordmark">Gibterm</div>
		<div class="splash-loader" aria-hidden="true"><span></span></div>
	</div>
{/if}

<ImagePreview />
<CommandPalette
	open={commandPaletteStore.open}
	{commands}
	onClose={() => commandPaletteStore.close()}
/>
<SshDialog bind:open={sshOpen} onconnect={openSsh} />

<style>
	.app-shell {
		background: transparent;
	}

	.terminal-backdrop {
		background:
			radial-gradient(circle at 15% 15%, var(--gt-accent-soft), transparent 42%),
			linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.16));
	}
	.inactive {
		visibility: hidden;
		pointer-events: none;
	}

	.splash-screen {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1.15rem;
		background:
			radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.18), transparent 34%), var(--gt-bg);
		opacity: 1;
		transition: opacity 360ms ease;
	}

	.splash-leaving {
		opacity: 0;
		pointer-events: none;
	}

	.splash-logo {
		width: clamp(88px, 18vw, 128px);
		height: auto;
		user-select: none;
		filter: drop-shadow(0 0 28px rgba(139, 92, 246, 0.28));
		animation: splash-in 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.splash-wordmark {
		color: var(--gt-fg);
		font-size: 0.85rem;
		font-weight: 600;
		letter-spacing: 0.28em;
		text-transform: uppercase;
		animation: splash-in 520ms 80ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.splash-loader {
		width: 112px;
		height: 2px;
		overflow: hidden;
		border-radius: 999px;
		background: var(--gt-border);
	}

	.splash-loader span {
		display: block;
		width: 38%;
		height: 100%;
		border-radius: inherit;
		background: #8b5cf6;
		animation: splash-load 1.1s ease-in-out infinite;
	}

	@keyframes splash-in {
		from {
			opacity: 0;
			transform: translateY(6px) scale(0.94);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes splash-load {
		from {
			transform: translateX(-120%);
		}
		to {
			transform: translateX(300%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.splash-screen {
			transition-duration: 1ms;
		}

		.splash-logo,
		.splash-wordmark,
		.splash-loader span {
			animation: none;
		}
	}
</style>
