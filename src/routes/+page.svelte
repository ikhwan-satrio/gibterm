<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { invoke } from '@tauri-apps/api/core';
	import Titlebar from '$lib/components/titlebar.svelte';
	import ShellTerminal from '$lib/components/shell-terminal.svelte';
	import FileTree from '$lib/components/file-tree.svelte';
	import ImagePreview from '$lib/components/image-preview.svelte';
	import CommandPalette from '$lib/components/command-palette.svelte';
	import SshDialog from '$lib/components/ssh-dialog.svelte';
	import KeybindPanel from '$lib/components/keybind-panel.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
	import { cwdStore } from '$lib/stores/cwd.svelte';
	import { commandPaletteStore } from '$lib/stores/command-palette.svelte';
	import type { PaletteCommand } from '$lib/stores/command-palette.svelte';
	import { previewStore } from '$lib/stores/preview.svelte';
	import { terminalForPane } from '$lib/stores/terminal-registry';
	import { sshCommandArgs, sshDestination, type SshConnection } from '$lib/ssh-config';
	import { createHotkeys, getFormatForDisplay } from '@tanstack/svelte-hotkeys';
	import {
		ChevronLeft,
		ChevronRight,
		Columns2,
		Highlighter,
		Keyboard,
		PanelLeft,
		PanelRightClose,
		Rows2,
		Search,
		Server,
		Settings,
		Terminal,
		X
	} from '@lucide/svelte';

	let sidebarOpen = $state(true);
	let sshOpen = $state(false);
	let keybindsOpen = $state(false);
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
		visual: formatForDisplay('Mod+Shift+Space'),
		splitRight: formatForDisplay('Mod+Shift+ArrowRight'),
		splitDown: formatForDisplay('Mod+Shift+ArrowDown'),
		closePane: formatForDisplay('Mod+Shift+ArrowLeft'),
		nextPane: formatForDisplay('Mod+Shift+ArrowUp'),
		keybinds: formatForDisplay('Mod+/')
	};

	function activeTerminal() {
		return terminalForPane(tabStore.activePane?.id);
	}

	function modalOpen(): boolean {
		return sshOpen || keybindsOpen || commandPaletteStore.open || previewStore.isOpen;
	}

	function refocusTerminal() {
		tick().then(() => {
			if (modalOpen()) return;
			const terminal = activeTerminal();
			if (!terminal || terminal.ui.searchOpen) return;
			terminal.focus();
		});
	}

	function closeCommandPalette() {
		commandPaletteStore.close();
		refocusTerminal();
	}

	function toggleCommandPalette() {
		if (commandPaletteStore.open) closeCommandPalette();
		else commandPaletteStore.openPalette();
	}

	function closeKeybindPanel() {
		keybindsOpen = false;
		refocusTerminal();
	}

	function toggleKeybindPanel() {
		if (keybindsOpen) {
			closeKeybindPanel();
			return;
		}
		commandPaletteStore.close();
		keybindsOpen = true;
	}

	function openSettings() {
		invoke('open_settings_window', { tab: null }).catch(console.error);
	}

	function openSsh(connection: SshConnection) {
		tabStore.addTab({
			title: connection.name?.trim() || sshDestination(connection),
			cwd: cwdStore.cwd || '~',
			kind: 'ssh',
			command: { program: 'ssh', args: sshCommandArgs(connection) },
			closeOnExit: true
		});
	}

	function closeActivePane() {
		if ((tabStore.activeTab?.panes.length ?? 0) <= 1) return;
		const pane = tabStore.activePane;
		if (pane) tabStore.closePane(pane.id);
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
			id: 'split-right',
			label: 'Split Pane Right',
			category: 'Panes',
			keywords: 'columns vertical side by side',
			shortcut: shortcuts.splitRight,
			icon: Columns2,
			run: () => tabStore.splitActive('row')
		},
		{
			id: 'split-down',
			label: 'Split Pane Down',
			category: 'Panes',
			keywords: 'rows horizontal stack',
			shortcut: shortcuts.splitDown,
			icon: Rows2,
			run: () => tabStore.splitActive('column')
		},
		{
			id: 'close-pane',
			label: 'Close Active Pane',
			category: 'Panes',
			keywords: 'split close exit',
			shortcut: shortcuts.closePane,
			icon: PanelRightClose,
			run: closeActivePane
		},
		{
			id: 'focus-next-pane',
			label: 'Focus Next Pane',
			category: 'Panes',
			keywords: 'switch cycle split',
			shortcut: shortcuts.nextPane,
			icon: ChevronRight,
			run: () => tabStore.focusRelativePane(1)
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
			id: 'show-keybinds',
			label: 'Show Keyboard Shortcuts',
			category: 'View',
			keywords: 'keybind keybinding hotkey help shortcuts',
			shortcut: shortcuts.keybinds,
			icon: Keyboard,
			run: () => (keybindsOpen = true)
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
			callback: toggleCommandPalette,
			options: () => ({
				capture: true,
				stopPropagation: true,
				enabled: !sshOpen && !keybindsOpen
			})
		},
		{
			hotkey: 'Mod+/',
			callback: toggleKeybindPanel,
			options: () => ({
				capture: true,
				stopPropagation: true,
				enabled: !sshOpen && !previewStore.isOpen
			})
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
		},
		{
			hotkey: 'Mod+Shift+ArrowRight',
			callback: () => tabStore.splitActive('row'),
			options: () => ({ capture: true, stopPropagation: true, enabled: !modalOpen() })
		},
		{
			hotkey: 'Mod+Shift+ArrowDown',
			callback: () => tabStore.splitActive('column'),
			options: () => ({ capture: true, stopPropagation: true, enabled: !modalOpen() })
		},
		{
			hotkey: 'Mod+Shift+ArrowLeft',
			callback: closeActivePane,
			options: () => ({ capture: true, stopPropagation: true, enabled: !modalOpen() })
		},
		{
			hotkey: 'Mod+Shift+ArrowUp',
			callback: () => tabStore.focusRelativePane(1),
			options: () => ({ capture: true, stopPropagation: true, enabled: !modalOpen() })
		}
	]);

	$effect(() => {
		const pane = tabStore.activePane;
		if (pane && pane.kind === 'terminal') {
			cwdStore.setCwd(pane.cwd);
		}
	});
</script>

<div class="app-shell flex h-screen w-screen flex-col overflow-hidden text-[var(--gt-fg)]">
	<Titlebar
		{sidebarOpen}
		onToggleSidebar={() => (sidebarOpen = !sidebarOpen)}
		onOpenSsh={() => (sshOpen = true)}
		onOpenKeybinds={() => (keybindsOpen = true)}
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
					<div
						class="flex h-full min-h-0 w-full min-w-0 {tab.layout === 'row'
							? 'flex-row'
							: tab.layout === 'column'
								? 'flex-col'
								: ''}"
					>
						{#each tab.panes as pane (pane.id)}
							<!-- svelte-ignore a11y_no_static_element_interactions -->
							<div
								class="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden {tab.panes
									.length > 1
									? pane.id === tab.activePaneId
										? 'pane-active'
										: 'pane-inactive'
									: ''}"
								onpointerdown={() => tabStore.setActivePane(tab.id, pane.id)}
							>
								{#if tab.panes.length > 1}
									<div
										class="flex h-6 shrink-0 items-center justify-between gap-2 border-b border-[var(--gt-border)] bg-[var(--gt-panel)] px-2 text-[10px] {pane.id ===
										tab.activePaneId
											? 'text-[var(--gt-fg)]'
											: 'text-[var(--gt-muted)]'}"
									>
										<div class="flex min-w-0 items-center gap-1.5">
											<span
												class="shrink-0 font-medium tracking-wider text-[var(--gt-subtle)] uppercase"
											>
												{pane.kind === 'ssh' ? 'SSH' : 'Shell'}
											</span>
											<span class="truncate">{pane.title}</span>
										</div>
										<button
											type="button"
											class="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
											title="Close pane"
											aria-label="Close pane"
											onpointerdown={(event) => event.stopPropagation()}
											onclick={(event) => {
												event.stopPropagation();
												tabStore.closePane(pane.id);
											}}
										>
											<X size={11} />
										</button>
									</div>
								{/if}
								<div class="relative min-h-0 flex-1 overflow-hidden">
									<ShellTerminal
										paneId={pane.id}
										cwd={pane.cwd}
										command={pane.command}
										active={tab.active && tab.activePaneId === pane.id}
									/>
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</main>
	</div>

	<footer
		class="flex h-6 shrink-0 items-center justify-between border-t border-[var(--gt-border)] bg-[var(--gt-panel)] px-3 text-[10px] text-[var(--gt-muted)]"
	>
		<span class="truncate">{cwdStore.cwd}</span>
		<span class="flex items-center gap-3">
			{#if tabStore.activePane}
				<span class="truncate text-[var(--gt-muted)]">
					<span class="text-[var(--gt-subtle)]">
						{tabStore.activePane.kind === 'ssh'
							? 'SSH'
							: tabStore.activePane.kind === 'editor'
								? 'Editor'
								: 'Shell'}
					</span>
					· {tabStore.activePane.title}
				</span>
			{/if}
			<span>{tabStore.tabs.length} {tabStore.tabs.length === 1 ? 'tab' : 'tabs'}</span>
			{#if (tabStore.activeTab?.panes.length ?? 0) > 1}
				<span>{tabStore.activeTab?.panes.length} panes</span>
			{/if}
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
<CommandPalette open={commandPaletteStore.open} {commands} onClose={closeCommandPalette} />
<SshDialog bind:open={sshOpen} onconnect={openSsh} />
<KeybindPanel bind:open={keybindsOpen} onClose={refocusTerminal} />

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

	.pane-active::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 5;
		pointer-events: none;
		box-shadow: inset 0 0 0 1px var(--gt-accent-border);
	}

	.pane-inactive::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 5;
		pointer-events: none;
		box-shadow: inset 0 0 0 1px var(--gt-border);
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
