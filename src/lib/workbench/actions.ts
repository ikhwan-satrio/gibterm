import { tick } from 'svelte';
import { invoke } from '@tauri-apps/api/core';
import { commandPaletteStore } from '$lib/stores/command-palette.svelte';
import { cwdStore } from '$lib/stores/cwd.svelte';
import { previewStore } from '$lib/stores/preview.svelte';
import { tabStore } from '$lib/stores/tabs.svelte';
import { terminalForPane } from '$lib/stores/terminal-registry';
import { togglesStore } from '$lib/stores/toggle-state.svelte';
import { sshCommandArgs, sshDestination, type SshConnection } from '$lib/ssh-config';

export function activeTerminal() {
	return terminalForPane(tabStore.activePane?.id);
}

export function isModalOpen(): boolean {
	return (
		togglesStore.sshOpen ||
		togglesStore.keybindsOpen ||
		togglesStore.emojiOpen ||
		commandPaletteStore.open ||
		previewStore.isOpen
	);
}

export function refocusTerminal(): void {
	tick().then(() => {
		if (isModalOpen()) return;
		const terminal = activeTerminal();
		if (!terminal || terminal.ui.searchOpen) return;
		terminal.focus();
	});
}

export function closeCommandPalette(): void {
	commandPaletteStore.close();
	refocusTerminal();
}

export function toggleCommandPalette(): void {
	if (commandPaletteStore.open) closeCommandPalette();
	else commandPaletteStore.openPalette();
}

export function closeKeybindPanel(): void {
	togglesStore.keybindsOpen = false;
	refocusTerminal();
}

export function toggleKeybindPanel(): void {
	if (togglesStore.keybindsOpen) {
		closeKeybindPanel();
		return;
	}
	commandPaletteStore.close();
	togglesStore.keybindsOpen = true;
}

export function openEmojiPanel(): void {
	commandPaletteStore.close();
	togglesStore.emojiOpen = true;
}

export function closeEmojiPanel(): void {
	togglesStore.emojiOpen = false;
	refocusTerminal();
}

export function toggleEmojiPanel(): void {
	if (togglesStore.emojiOpen) {
		closeEmojiPanel();
		return;
	}
	openEmojiPanel();
}

export function insertEmoji(emoji: string): void {
	activeTerminal()?.insertText(emoji);
}

export function closeActivePane(): void {
	if ((tabStore.activeTab?.panes.length ?? 0) <= 1) return;
	const pane = tabStore.activePane;
	if (pane) tabStore.closePane(pane.id);
}

export function openSettingsWindow(tab: string | null = null): void {
	invoke('open_settings_window', { tab }).catch(console.error);
}

export function openSshConnection(connection: SshConnection): void {
	tabStore.addTab({
		title: connection.name?.trim() || sshDestination(connection),
		cwd: cwdStore.cwd || '~',
		kind: 'ssh',
		command: { program: 'ssh', args: sshCommandArgs(connection) },
		closeOnExit: true
	});
}

export function openSourceControl(): void {
	togglesStore.setSidebarView('git');
}
