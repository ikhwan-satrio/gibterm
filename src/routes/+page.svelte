<script lang="ts">
	import { untrack } from 'svelte';
	import AppSidebar from '$lib/components/app/app-sidebar.svelte';
	import SplashScreen from '$lib/components/app/splash-screen.svelte';
	import StatusBar from '$lib/components/app/status-bar.svelte';
	import TerminalWorkspace from '$lib/components/app/terminal-workspace.svelte';
	import CommandPalette from '$lib/components/command-palette.svelte';
	import ImagePreview from '$lib/components/image-preview.svelte';
	import KeybindPanel from '$lib/components/keybind-panel.svelte';
	import SshDialog from '$lib/components/ssh-dialog.svelte';
	import Titlebar from '$lib/components/titlebar.svelte';
	import { commandsService } from '$lib/@services/commands';
	import { keybindsService } from '$lib/@services/keybinds';
	import { commandPaletteStore } from '$lib/stores/command-palette.svelte';
	import { cwdStore } from '$lib/stores/cwd.svelte';
	import { gitStore } from '$lib/stores/git.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
	import { togglesStore } from '$lib/stores/toggle-state.svelte';
	import { closeCommandPalette, openSshConnection, refocusTerminal } from '$lib/workbench/actions';

	const commands = $derived(commandsService.commands);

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
		onOpenKeybinds={() => (togglesStore.keybindsOpen = true)}
	/>

	<div class="flex min-h-0 flex-1 overflow-hidden">
		<AppSidebar />
		<TerminalWorkspace />
	</div>

	<StatusBar />
</div>

<SplashScreen />
<ImagePreview />
<CommandPalette open={commandPaletteStore.open} {commands} onClose={closeCommandPalette} />
<SshDialog bind:open={togglesStore.sshOpen} onconnect={openSshConnection} />
<KeybindPanel bind:open={togglesStore.keybindsOpen} onClose={refocusTerminal} />

<style>
	.app-shell {
		background: transparent;
	}
</style>
