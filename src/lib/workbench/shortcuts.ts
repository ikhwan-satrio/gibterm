import { getFormatForDisplay } from '@tanstack/svelte-hotkeys';

export const HOTKEYS = {
	palette: 'Mod+Shift+P',
	keybinds: 'Mod+/',
	sidebar: 'Mod+B',
	sourceControl: 'Mod+Shift+G',
	settings: 'Mod+,',
	search: 'Mod+Shift+F',
	visual: 'Mod+Shift+Space',
	splitRight: 'Mod+Shift+\\',
	splitRightDisplay: 'Mod+Shift+|',
	splitDown: 'Mod+Shift+-',
	closePane: 'Mod+Shift+Backspace',
	nextPane: 'Mod+Shift+ArrowRight',
	previousPane: 'Mod+Shift+ArrowLeft',
	newTab: 'Mod+Shift+T',
	closeTab: 'Mod+Shift+W',
	copy: 'Mod+Shift+C',
	paste: 'Mod+V',
	emoji: 'Mod+Shift+E'
} as const;

export function tabSlotHotkey(num: number): string {
	return `Mod+Shift+${num}`;
}

const formatter = getFormatForDisplay();

export function formatHotkey(combo: string): string {
	try {
		return formatter(combo as never);
	} catch {
		return combo;
	}
}
