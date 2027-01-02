import { createHotkeys } from '@tanstack/svelte-hotkeys';
import { previewStore } from '$lib/stores/preview.svelte';
import { tabStore } from '$lib/stores/tabs.svelte';
import { togglesStore } from '$lib/stores/toggle-state.svelte';
import {
	activeTerminal,
	closeActivePane,
	closeCommandPalette,
	closeKeybindPanel,
	isModalOpen,
	openSettingsWindow,
	openSourceControl,
	toggleCommandPalette,
	toggleEmojiPanel,
	toggleKeybindPanel
} from '$lib/workbench/actions';
import { formatHotkey, HOTKEYS, tabSlotHotkey } from '$lib/workbench/shortcuts';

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
	private initialized = false;
	private cleanupRawListener: (() => void) | null = null;

	private asHotkey(combo: string) {
		return combo as never;
	}

	private formatKey(combo: string): string {
		return formatHotkey(combo);
	}

	private tabSlotHotkeys() {
		return TAB_NUMBERS.map((num) => ({
			hotkey: this.asHotkey(tabSlotHotkey(num)),
			callback: () => {
				tabStore.activateNumber(num, num === 9);
			},
			options: () => ({
				capture: true,
				stopPropagation: true,
				enabled: !isModalOpen()
			})
		}));
	}

	private handleRawKeyDown = (event: KeyboardEvent) => {
		if (isModalOpen()) return;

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

		// Fallback for Mod+Shift+\ on Linux/Wayland/WebKitGTK.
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
				hotkey: HOTKEYS.palette,
				callback: toggleCommandPalette,
				options: () => ({
					capture: true,
					stopPropagation: true,
					enabled: !togglesStore.sshOpen && !togglesStore.keybindsOpen && !togglesStore.emojiOpen
				})
			},
			{
				hotkey: HOTKEYS.keybinds,
				callback: toggleKeybindPanel,
				options: () => ({
					capture: true,
					stopPropagation: true,
					enabled: !togglesStore.sshOpen && !togglesStore.emojiOpen && !previewStore.isOpen
				})
			},
			{
				hotkey: HOTKEYS.emoji,
				callback: toggleEmojiPanel,
				options: () => ({
					capture: true,
					stopPropagation: true,
					enabled: !togglesStore.sshOpen && !togglesStore.keybindsOpen && !previewStore.isOpen
				})
			},
			{
				hotkey: HOTKEYS.sidebar,
				callback: () => togglesStore.toggleSidebar(),
				options: { capture: true, stopPropagation: true }
			},
			{
				hotkey: HOTKEYS.sourceControl,
				callback: openSourceControl,
				options: { capture: true, stopPropagation: true }
			},
			{
				hotkey: HOTKEYS.settings,
				callback: () => openSettingsWindow(),
				options: { capture: true, stopPropagation: true }
			},
			{
				hotkey: HOTKEYS.search,
				callback: () => activeTerminal()?.openSearch(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: HOTKEYS.visual,
				callback: () => activeTerminal()?.toggleVisual(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: this.asHotkey(HOTKEYS.splitRight),
				callback: () => tabStore.splitActive('row'),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: this.asHotkey(HOTKEYS.splitDown),
				callback: () => tabStore.splitActive('column'),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: HOTKEYS.closePane,
				callback: closeActivePane,
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: HOTKEYS.nextPane,
				callback: () => tabStore.focusRelativePane(1),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: HOTKEYS.previousPane,
				callback: () => tabStore.focusRelativePane(-1),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: HOTKEYS.closeTab,
				callback: () => tabStore.closeActiveTab(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			{
				hotkey: HOTKEYS.newTab,
				callback: () => tabStore.addTab(),
				options: () => ({ capture: true, stopPropagation: true, enabled: !isModalOpen() })
			},
			...this.tabSlotHotkeys()
		]);
	}

	destroy() {
		this.cleanupRawListener?.();
		this.cleanupRawListener = null;
		this.initialized = false;
	}

	closeCommandPalette() {
		closeCommandPalette();
	}

	toggleCommandPalette() {
		toggleCommandPalette();
	}

	closeKeybindPanel() {
		closeKeybindPanel();
	}

	toggleKeybindPanel() {
		toggleKeybindPanel();
	}

	getGroups(): KeybindGroup[] {
		return [
			{
				title: 'Global',
				items: [
					{ label: 'Open command palette', keys: [this.formatKey(HOTKEYS.palette)] },
					{ label: 'Show keyboard shortcuts', keys: [this.formatKey(HOTKEYS.keybinds)] },
					{ label: 'Toggle sidebar', keys: [this.formatKey(HOTKEYS.sidebar)] },
					{ label: 'Show source control', keys: [this.formatKey(HOTKEYS.sourceControl)] },
					{ label: 'Open settings', keys: [this.formatKey(HOTKEYS.settings)] }
				]
			},
			{
				title: 'Tabs',
				items: [
					{ label: 'New tab', keys: [this.formatKey(HOTKEYS.newTab)] },
					{ label: 'Close tab', keys: [this.formatKey(HOTKEYS.closeTab)] },
					{ label: 'Previous tab', keys: ['Ctrl+Shift+←'] },
					{ label: 'Next tab', keys: ['Ctrl+Shift+→'] },
					{
						label: 'Switch tab by number',
						keys: [this.formatKey(tabSlotHotkey(1)), this.formatKey(tabSlotHotkey(9))],
						note: '1–9 (9 jumps to last tab)'
					}
				]
			},
			{
				title: 'Terminal',
				items: [
					{ label: 'Search terminal output', keys: [this.formatKey(HOTKEYS.search)] },
					{ label: 'Visual select output', keys: [this.formatKey(HOTKEYS.visual)] },
					{ label: 'Copy selection', keys: [this.formatKey(HOTKEYS.copy)] },
					{ label: 'Paste into terminal', keys: [this.formatKey(HOTKEYS.paste)] },
					{ label: 'Insert emoji', keys: [this.formatKey(HOTKEYS.emoji)] }
				]
			},
			{
				title: 'Panes',
				items: [
					{ label: 'Split pane vertical', keys: [this.formatKey(HOTKEYS.splitRight)] },
					{ label: 'Split pane horizontal', keys: [this.formatKey(HOTKEYS.splitDown)] },
					{ label: 'Close active pane', keys: [this.formatKey(HOTKEYS.closePane)] },
					{ label: 'Focus previous pane', keys: ['Ctrl+Alt+←'] },
					{ label: 'Focus next pane', keys: ['Ctrl+Alt+→'] },
					{ label: 'Focus next pane (alt)', keys: [this.formatKey(HOTKEYS.nextPane)] },
					{ label: 'Focus previous pane (alt)', keys: [this.formatKey(HOTKEYS.previousPane)] }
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
					{ label: 'Next / previous word', keys: ['w', 'b', 'e'], note: 'Uppercase for WORD' },
					{ label: 'Character selection', keys: ['v'] },
					{ label: 'Line selection', keys: ['V'] },
					{ label: 'Swap selection end', keys: ['o'] },
					{ label: 'Copy selection', keys: ['y', 'Enter'] },
					{ label: 'Cancel visual mode', keys: ['Esc', 'q'] },
					{ label: 'Jump to top / bottom', keys: ['g', 'G'] },
					{ label: 'Viewport top / middle / bottom', keys: ['H', 'M', 'L'] },
					{ label: 'Line start / first non-blank / end', keys: ['0', '^', '$'] },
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
