import type { PaletteCommand } from '$lib/stores/command-palette.svelte';
import { tabStore } from '$lib/stores/tabs.svelte';
import { togglesStore } from '$lib/stores/toggle-state.svelte';
import {
	activeTerminal,
	closeActivePane,
	openEmojiPanel,
	openSettingsWindow,
	openSourceControl
} from '$lib/workbench/actions';
import { formatHotkey, HOTKEYS } from '$lib/workbench/shortcuts';
import {
	ChevronLeft,
	ChevronRight,
	Columns2,
	GitBranch,
	Highlighter,
	Keyboard,
	PanelLeft,
	PanelRightClose,
	Rows2,
	Search,
	Server,
	Settings,
	Smile,
	Terminal,
	X
} from '@lucide/svelte';

export class CommandsService {
	readonly shortcuts = {
		palette: formatHotkey(HOTKEYS.palette),
		sidebar: formatHotkey(HOTKEYS.sidebar),
		settings: formatHotkey(HOTKEYS.settings),
		search: formatHotkey(HOTKEYS.search),
		visual: formatHotkey(HOTKEYS.visual),
		splitRight: formatHotkey(HOTKEYS.splitRightDisplay),
		splitDown: formatHotkey(HOTKEYS.splitDown),
		closePane: formatHotkey(HOTKEYS.closePane),
		nextPane: formatHotkey(HOTKEYS.nextPane),
		previousPane: formatHotkey(HOTKEYS.previousPane),
		keybinds: formatHotkey(HOTKEYS.keybinds),
		sourceControl: formatHotkey(HOTKEYS.sourceControl),
		emoji: formatHotkey(HOTKEYS.emoji)
	};

	get commands(): PaletteCommand[] {
		return [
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
				run: () => (togglesStore.sshOpen = true)
			},
			{
				id: 'search-terminal',
				label: 'Search Terminal Output',
				category: 'Terminal',
				keywords: 'find text scrollback output',
				shortcut: this.shortcuts.search,
				icon: Search,
				run: () => activeTerminal()?.openSearch()
			},
			{
				id: 'visual-terminal',
				label: 'Visual Select Output',
				category: 'Terminal',
				keywords: 'copy select lines keyboard vim visual',
				shortcut: this.shortcuts.visual,
				icon: Highlighter,
				run: () => activeTerminal()?.enterVisual('char')
			},
			{
				id: 'insert-emoji',
				label: 'Insert Emoji',
				category: 'Terminal',
				keywords: 'emoji smile symbol picker type text',
				shortcut: this.shortcuts.emoji,
				icon: Smile,
				run: openEmojiPanel
			},
			{
				id: 'split-right',
				label: 'Split Pane Right',
				category: 'Panes',
				keywords: 'columns vertical side by side',
				shortcut: this.shortcuts.splitRight,
				icon: Columns2,
				run: () => tabStore.splitActive('row')
			},
			{
				id: 'split-down',
				label: 'Split Pane Down',
				category: 'Panes',
				keywords: 'rows horizontal stack',
				shortcut: this.shortcuts.splitDown,
				icon: Rows2,
				run: () => tabStore.splitActive('column')
			},
			{
				id: 'close-pane',
				label: 'Close Active Pane',
				category: 'Panes',
				keywords: 'split close exit',
				shortcut: this.shortcuts.closePane,
				icon: PanelRightClose,
				run: closeActivePane
			},
			{
				id: 'focus-next-pane',
				label: 'Focus Next Pane',
				category: 'Panes',
				keywords: 'switch cycle split',
				shortcut: this.shortcuts.nextPane,
				icon: ChevronRight,
				run: () => tabStore.focusRelativePane(1)
			},
			{
				id: 'toggle-sidebar',
				label: 'Toggle Sidebar',
				category: 'View',
				keywords: 'explorer panel files',
				shortcut: this.shortcuts.sidebar,
				icon: PanelLeft,
				run: () => togglesStore.toggleSidebar()
			},
			{
				id: 'open-settings',
				label: 'Open Settings',
				category: 'Preferences',
				keywords: 'preferences configuration',
				shortcut: this.shortcuts.settings,
				icon: Settings,
				run: () => openSettingsWindow()
			},
			{
				id: 'show-keybinds',
				label: 'Show Keyboard Shortcuts',
				category: 'View',
				keywords: 'keybind keybinding hotkey help shortcuts',
				shortcut: this.shortcuts.keybinds,
				icon: Keyboard,
				run: () => (togglesStore.keybindsOpen = true)
			},
			{
				id: 'show-source-control',
				label: 'Show Source Control',
				category: 'View',
				keywords: 'git branch changes commit stage diff source control',
				shortcut: this.shortcuts.sourceControl,
				icon: GitBranch,
				run: openSourceControl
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
		];
	}
}

export const commandsService = new CommandsService();
