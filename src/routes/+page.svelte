<script lang="ts">
	import { untrack, type Component } from 'svelte';
	import AppSidebar from '$lib/components/app/app-sidebar.svelte';
	import SplashScreen from '$lib/components/app/splash-screen.svelte';
	import TerminalWorkspace from '$lib/components/app/terminal-workspace.svelte';
	import Titlebar from '$lib/components/titlebar.svelte';
	import { commandsService } from '$lib/@services/commands';
	import { keybindsService } from '$lib/@services/keybinds';
	import { commandPaletteStore, type PaletteCommand } from '$lib/stores/command-palette.svelte';
	import { cwdStore } from '$lib/stores/cwd.svelte';
	import { gitStore } from '$lib/stores/git.svelte';
	import { previewStore } from '$lib/stores/preview.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
	import { togglesStore } from '$lib/stores/toggle-state.svelte';
	import type { SshConnection } from '$lib/ssh-config';
	import {
		closeCommandPalette,
		insertEmoji,
		openEmojiPanel,
		openSshConnection,
		refocusTerminal
	} from '$lib/workbench/actions';

	type ImagePreviewComponent = Component;
	type CommandPaletteComponent = Component<{
		open: boolean;
		commands: PaletteCommand[];
		onClose: () => void;
	}>;
	type SshDialogComponent = Component<{
		open: boolean;
		onconnect: (connection: SshConnection) => void;
	}>;
	type KeybindPanelComponent = Component<{ open: boolean; onClose?: () => void }>;
	type EmojiPanelComponent = Component<{
		open: boolean;
		onSelect?: (emoji: string) => void;
		onClose?: () => void;
	}>;

	const commands = $derived(commandsService.commands);

	let ImagePreview = $state<ImagePreviewComponent | null>(null);
	let CommandPalette = $state<CommandPaletteComponent | null>(null);
	let SshDialog = $state<SshDialogComponent | null>(null);
	let KeybindPanel = $state<KeybindPanelComponent | null>(null);
	let EmojiPanel = $state<EmojiPanelComponent | null>(null);

	$effect(() => {
		if (previewStore.isOpen && !ImagePreview) {
			void import('$lib/components/image-preview.svelte').then((module) => {
				ImagePreview = module.default;
			});
		}
	});

	$effect(() => {
		if (commandPaletteStore.open && !CommandPalette) {
			void import('$lib/components/command-palette.svelte').then((module) => {
				CommandPalette = module.default;
			});
		}
	});

	$effect(() => {
		if (togglesStore.sshOpen && !SshDialog) {
			void import('$lib/components/ssh-dialog.svelte').then((module) => {
				SshDialog = module.default;
			});
		}
	});

	$effect(() => {
		if (togglesStore.keybindsOpen && !KeybindPanel) {
			void import('$lib/components/keybind-panel.svelte').then((module) => {
				KeybindPanel = module.default;
			});
		}
	});

	$effect(() => {
		if (togglesStore.emojiOpen && !EmojiPanel) {
			void import('$lib/components/emoji-panel.svelte').then((module) => {
				EmojiPanel = module.default;
			});
		}
	});

	$effect(() => {
		keybindsService.init();
	});

	$effect(() => {
		const pane = tabStore.activePane;
		if (pane && pane.kind === 'terminal') {
			const cwd = pane.cwd;
			untrack(() => cwdStore.setCwd(cwd));
		}
	});

	$effect(() => {
		const cwd = cwdStore.cwd;
		untrack(() => gitStore.setCwd(cwd));
	});

	$effect(() => {
		if (!togglesStore.sidebarOpen || togglesStore.sidebarView !== 'git') return;
		untrack(() => void gitStore.refresh(true));
		return gitStore.startWatching();
	});
</script>

<div class="app-shell flex h-screen w-screen flex-col overflow-hidden text-[var(--gt-fg)]">
	<Titlebar
		sidebarOpen={togglesStore.sidebarOpen}
		onToggleSidebar={() => togglesStore.toggleSidebar()}
		onOpenSsh={() => (togglesStore.sshOpen = true)}
		onOpenEmoji={openEmojiPanel}
		onOpenKeybinds={() => (togglesStore.keybindsOpen = true)}
	/>

	<div class="flex min-h-0 flex-1 overflow-hidden">
		<AppSidebar />
		<TerminalWorkspace />
	</div>
</div>

<SplashScreen />
{#if ImagePreview}
	<ImagePreview />
{/if}
{#if CommandPalette}
	<CommandPalette open={commandPaletteStore.open} {commands} onClose={closeCommandPalette} />
{/if}
{#if SshDialog}
	<SshDialog bind:open={togglesStore.sshOpen} onconnect={openSshConnection} />
{/if}
{#if KeybindPanel}
	<KeybindPanel bind:open={togglesStore.keybindsOpen} onClose={refocusTerminal} />
{/if}
{#if EmojiPanel}
	<EmojiPanel bind:open={togglesStore.emojiOpen} onSelect={insertEmoji} onClose={refocusTerminal} />
{/if}

<style>
	.app-shell {
		background: transparent;
	}
</style>
