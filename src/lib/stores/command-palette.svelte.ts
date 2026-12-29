import type { Component } from 'svelte';

export interface PaletteCommand {
	id: string;
	label: string;
	category?: string;
	shortcut?: string;
	keywords?: string;
	icon?: Component<{ size?: number | string; class?: string }>;
	run: () => void;
}

class CommandPaletteStore {
	open = $state(false);

	openPalette(): void {
		this.open = true;
	}

	toggle(): void {
		this.open = !this.open;
	}

	close(): void {
		this.open = false;
	}
}

export const commandPaletteStore = new CommandPaletteStore();
