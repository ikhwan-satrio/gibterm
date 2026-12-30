import { getFormatForDisplay } from '@tanstack/svelte-hotkeys';

export interface KeybindItem {
	label: string;
	keys: string[];
	note?: string;
}

export interface KeybindGroup {
	title: string;
	items: KeybindItem[];
}

export function getKeybindGroups(): KeybindGroup[] {
	const format = getFormatForDisplay();
	return [
		{
			title: 'Global',
			items: [
				{ label: 'Open command palette', keys: [format('Mod+Shift+P')] },
				{ label: 'Show keyboard shortcuts', keys: [format('Mod+/')] },
				{ label: 'Toggle sidebar', keys: [format('Mod+B')] },
				{ label: 'Open settings', keys: [format('Mod+,')] }
			]
		},
		{
			title: 'Terminal',
			items: [
				{ label: 'Search terminal output', keys: [format('Mod+Shift+F')] },
				{ label: 'Visual select output', keys: [format('Mod+Shift+Space')] },
				{ label: 'Copy selection', keys: [format('Mod+Shift+C')] },
				{ label: 'Paste into terminal', keys: [format('Mod+V')] }
			]
		},
		{
			title: 'Panes',
			items: [
				{ label: 'Split pane right', keys: [format('Mod+Shift+ArrowRight')] },
				{ label: 'Split pane down', keys: [format('Mod+Shift+ArrowDown')] },
				{ label: 'Close active pane', keys: [format('Mod+Shift+ArrowLeft')] },
				{ label: 'Focus next pane', keys: [format('Mod+Shift+ArrowUp')] }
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
