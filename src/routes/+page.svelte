<script lang="ts">
	import { invoke } from '@tauri-apps/api/core';
	import Titlebar from '$lib/components/titlebar.svelte';
	import ShellTerminal from '$lib/components/shell-terminal.svelte';
	import FileTree from '$lib/components/file-tree.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
	import { cwdStore } from '$lib/stores/cwd.svelte';

	let sidebarOpen = $state(true);

	function handleCwdChange(cwd: string) {
		cwdStore.setCwd(cwd);
	}

	function handleKeydown(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && event.key === ',') {
			event.preventDefault();
			invoke('open_settings_window', { tab: null }).catch(console.error);
		}
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
			event.preventDefault();
			sidebarOpen = !sidebarOpen;
		}
	}

	$effect(() => {
		const active = tabStore.activeTab;
		if (active) {
			cwdStore.setCwd(active.cwd);
		}
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="app-shell flex h-screen w-screen flex-col overflow-hidden text-[var(--gt-fg)]">
	<Titlebar {sidebarOpen} onToggleSidebar={() => (sidebarOpen = !sidebarOpen)} />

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
					<ShellTerminal tabId={tab.id} onCwdChange={handleCwdChange} />
				</div>
			{/each}
		</main>
	</div>

	<footer
		class="flex h-6 shrink-0 items-center justify-between border-t border-[var(--gt-border)] bg-[var(--gt-panel)] px-3 text-[10px] text-[var(--gt-muted)]"
	>
		<span class="truncate">{cwdStore.cwd}</span>
		<span class="flex items-center gap-3">
			<span>{tabStore.tabs.length} {tabStore.tabs.length === 1 ? 'terminal' : 'terminals'}</span>
			<span class="text-[var(--gt-subtle)]">Gibterm</span>
		</span>
	</footer>
</div>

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
</style>
