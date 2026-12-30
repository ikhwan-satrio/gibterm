import { createHotkeys, getFormatForDisplay } from '@tanstack/svelte-hotkeys';
import { commandPaletteStore } from '$lib/stores/command-palette.svelte';
import { previewStore } from '$lib/stores/preview.svelte';
import { terminalForPane } from '$lib/stores/terminal-registry';
import { tabStore } from '$lib/stores/tabs.svelte';
import { togglesStore } from '$lib/stores/toggle-state.svelte';
import { invoke } from '@tauri-apps/api/core';
import { tick } from 'svelte';

export interface KeybindItem {
	label: string;
	keys: string[];
	note?: string;
}

export interface KeybindGroup {
	title: string;
	items: KeybindItem[];
}

const TAB_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export class KeybindsService {
	private readonly formatForDisplay = getFormatForDisplay();
	private initialized = false;
	private cleanupRawListener: (() => void) | null = null;

	private asHotkey(combo: string) {
		return combo as never;
	}

	private formatKey(combo: string): string {
		try {
			return this.formatForDisplay(this.asHotkey(combo));
		} catch {
			return combo;
		}
	}

	private activeTerminal() {
		return terminalForPane(tabStore.activePane?.id);
	}

	private modalOpen(): boolean {
		return (
			togglesStore.sshOpen ||
			togglesStore.keybindsOpen ||
			commandPaletteStore.open ||
			previewStore.isOpen
		);
	}

	private refocusTerminal() {
		tick().then(() => {
			if (this.modalOpen()) return;
			const terminal = this.activeTerminal();
			if (!terminal || terminal.ui.searchOpen) return;
			terminal.focus();
		});
	}

	private closeActivePane() {
		if ((tabStore.activeTab?.panes.length ?? 0) <= 1) return;
		const pane = tabStore.activePane;
		if (pane) tabStore.closePane(pane.id);
	}

	private openSettings() {
		invoke('open_settings_window', { tab: null }).catch(console.error);
	}

	closeCommandPalette() {
		commandPaletteStore.close();
		this.refocusTerminal();
	}

	toggleCommandPalette() {
		if (commandPaletteStore.open) this.closeCommandPalette();
		else commandPaletteStore.openPalette();
	}

	closeKeybindPanel() {
		togglesStore.keybindsOpen = false;
		this.refocusTerminal();
	}

	toggleKeybindPanel() {
		if (togglesStore.keybindsOpen) {
			this.closeKeybindPanel();
			return;
		}
		commandPaletteStore.close();
		togglesStore.keybindsOpen = true;
	}

	private tabSlotHotkeys() {
		return TAB_NUMBERS.map((num) => ({
			hotkey: this.asHotkey(`Mod+Shift+${num}`),
			callback: () => {
				tabStore.activateNumber(num, num === 9);
			},
			options: () => ({
				capture: true,
				stopPropagation: true,
				enabled: !this.modalOpen()
			})
		}));
	}

	private handleRawKeyDown = (event: KeyboardEvent) => {
		if (this.modalOpen()) return;

		// Ctrl+Shift+ArrowLeft / ArrowRight -> switch tab
		// Ctrl+Alt+ArrowLeft / ArrowRight   -> switch split pane
		if (event.ctrlKey && !event.metaKey) {
			const isPrev = event.code === 'ArrowLeft' || event.key === 'ArrowLeft';
			const isNext = event.code === 'ArrowRight' || event.key === 'ArrowRight';
			if (isPrev || isNext) {
				const delta = isNext ? 1 : -1;

				if (event.shiftKey && !event.altKey) {
					event.preventDefault();
					event.stopPropagation();
					tabStore.activateRelative(delta);
					return;
				}

				if (event.altKey && !event.shiftKey) {
					event.preventDefault();
					event.stopPropagation();
					tabStore.focusRelativePane(delta);
					return;
				}
			}
		}

		// Fallback Mod+Shift+| (Backslash + Shift) di Linux/Wayland/WebKitGTK
		if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey) {
			if (event.code === 'Backslash' || event.key === '|') {
				event.preventDefault();
				event.stopPropagation();
				tabStore.splitActive('row');
			}
		}
	};

	init() {
		if (this.initialized) return;
		this.initialized = true;

		if (typeof window !== 'undefined') {
			window.addEventListener('keydown', this.handleRawKeyDown, true);
			this.cleanupRawListener = () =>
				window.removeEventListener('keydown', this.handleRawKeyDown, true);
		}

		createHotkeys([
			{
				hotkey: 'Mod+Shift+P',
				callback: () => this.toggleCommandPalette(),
				options: () => ({
					capture: true,
					stopPropagation: true,
					enabled: !togglesStore.sshOpen && !togglesStore.keybindsOpen
				})
			},
			{
				hotkey: 'Mod+/',
				callback: () => this.toggleKeybindPanel(),
				options: () => ({
					capture: true,
					stopPropagation: true,
					enabled: !togglesStore.sshOpen && !previewStore.isOpen
				})
			},
			{
				hotkey: 'Mod+B',
				callback: () => (togglesStore.sidebarOpen = !togglesStore.sidebarOpen),
				options: { capture: true, stopPropagation: true }
			},
			{
				hotkey: 'Mod+,',
				callback: () => this.openSettings(),
				options: { capture: true, stopPropagation: true }
			},
			{
				hotkey: 'Mod+Shift+F',
				callback: () => this.activeTerminal()?.openSearch(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: 'Mod+Shift+Space',
				callback: () => this.activeTerminal()?.toggleVisual(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: this.asHotkey('Mod+Shift+\\'),
				callback: () => tabStore.splitActive('row'),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: this.asHotkey('Mod+Shift+-'),
				callback: () => tabStore.splitActive('column'),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: 'Mod+Shift+Backspace',
				callback: () => this.closeActivePane(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: 'Mod+Shift+ArrowRight',
				callback: () => tabStore.focusRelativePane(1),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: 'Mod+Shift+ArrowLeft',
				callback: () => tabStore.focusRelativePane(-1),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: 'Mod+Shift+W',
				callback: () => tabStore.closeActiveTab(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			{
				hotkey: 'Mod+Shift+T',
				callback: () => tabStore.addTab(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !this.modalOpen() })
			},
			...this.tabSlotHotkeys()
		]);
	}

	destroy() {
		this.cleanupRawListener?.();
		this.cleanupRawListener = null;
		this.initialized = false;
	}

	getGroups(): KeybindGroup[] {
		return [
			{
				title: 'Global',
				items: [
					{ label: 'Open command palette', keys: [this.formatKey('Mod+Shift+P')] },
					{ label: 'Show keyboard shortcuts', keys: [this.formatKey('Mod+/')] },
					{ label: 'Toggle sidebar', keys: [this.formatKey('Mod+B')] },
					{ label: 'Open settings', keys: [this.formatKey('Mod+,')] }
				]
			},
			{
				title: 'Tabs',
				items: [
					{ label: 'New tab', keys: [this.formatKey('Mod+Shift+T')] },
					{ label: 'Close tab', keys: [this.formatKey('Mod+Shift+W')] },
					{ label: 'Previous tab', keys: ['Ctrl+Shift+←'] },
					{ label: 'Next tab', keys: ['Ctrl+Shift+→'] },
					{
						label: 'Switch tab by number',
						keys: [this.formatKey('Mod+Shift+1'), this.formatKey('Mod+Shift+9')],
						note: '1–9 (9 jumps to last tab)'
					}
				]
			},
			{
				title: 'Terminal',
				items: [
					{ label: 'Search terminal output', keys: [this.formatKey('Mod+Shift+F')] },
					{ label: 'Visual select output', keys: [this.formatKey('Mod+Shift+Space')] },
					{ label: 'Copy selection', keys: [this.formatKey('Mod+Shift+C')] },
					{ label: 'Paste into terminal', keys: [this.formatKey('Mod+V')] }
				]
			},
			{
				title: 'Panes',
				items: [
					{ label: 'Split pane vertical', keys: [this.formatKey('Mod+Shift+\\')] },
					{ label: 'Split pane horizontal', keys: [this.formatKey('Mod+Shift+-')] },
					{ label: 'Close active pane', keys: [this.formatKey('Mod+Shift+Backspace')] },
					{ label: 'Focus previous pane', keys: ['Ctrl+Alt+←'] },
					{ label: 'Focus next pane', keys: ['Ctrl+Alt+→'] },
					{ label: 'Focus next pane (alt)', keys: [this.formatKey('Mod+Shift+ArrowRight')] },
					{ label: 'Focus previous pane (alt)', keys: [this.formatKey('Mod+Shift+ArrowLeft')] }
				]
			},
			{
				title: 'Terminal search',
				items: [
					{ label: 'Next match', keys: ['Enter'] },
					{ label: 'Previous match', keys: ['Shift+Enter'] },
					{ label: 'Close search', keys: ['Esc'] }
				]
			},
			{
				title: 'Visual mode',
				items: [
					{ label: 'Move cursor', keys: ['h', 'j', 'k', 'l'], note: 'Arrow keys also work' },
					{ label: 'Character selection', keys: ['v'] },
					{ label: 'Line selection', keys: ['V'] },
					{ label: 'Copy selection', keys: ['y', 'Enter'] },
					{ label: 'Cancel visual mode', keys: ['Esc', 'q'] },
					{ label: 'Jump to top / bottom', keys: ['g', 'G'] },
					{ label: 'Home / end of line', keys: ['Home', 'End', '0', '$'] },
					{ label: 'Page up / down', keys: ['Ctrl+U', 'Ctrl+D'] }
				]
			}
		];
	}
}

export const keybindsService = new KeybindsService();

export function initKeybinds() {
	keybindsService.init();
}

export function getKeybindGroups(): KeybindGroup[] {
	return keybindsService.getGroups();
}
