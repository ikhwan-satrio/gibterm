<script lang="ts">
	import ShellTerminal from '$lib/components/shell-terminal.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
</script>

<main class="relative min-w-0 flex-1 overflow-hidden">
	<div class="terminal-backdrop pointer-events-none absolute inset-0"></div>
	{#each tabStore.tabs as tab (tab.id)}
		<div class="absolute inset-0" class:inactive={!tab.active}>
			<div
				class="flex h-full min-h-0 w-full min-w-0 {tab.layout === 'row'
					? 'flex-row'
					: tab.layout === 'column'
						? 'flex-col'
						: ''}"
			>
				{#each tab.panes as pane (pane.id)}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						class="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden {tab.panes.length >
						1
							? pane.id === tab.activePaneId
								? 'pane-active'
								: 'pane-inactive'
							: ''}"
						onpointerdown={() => tabStore.setActivePane(tab.id, pane.id)}
					>
						<div class="relative min-h-0 flex-1 overflow-hidden">
							<ShellTerminal
								paneId={pane.id}
								cwd={pane.cwd}
								command={pane.command}
								active={tab.active && tab.activePaneId === pane.id}
								visible={tab.active}
							/>
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/each}
</main>

<style>
	.terminal-backdrop {
		background:
			radial-gradient(circle at 15% 15%, var(--gt-accent-soft), transparent 42%),
			linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.16));
	}
	.inactive {
		visibility: hidden;
		pointer-events: none;
	}

	.pane-active::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 5;
		pointer-events: none;
		box-shadow: inset 0 0 0 1px var(--gt-accent-border);
	}

	.pane-inactive::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 5;
		pointer-events: none;
		box-shadow: inset 0 0 0 1px var(--gt-border);
	}
</style>
