<script lang="ts">
	import ShellTerminal from '$lib/components/shell-terminal.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
	import { X } from '@lucide/svelte';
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
						{#if tab.panes.length > 1}
							<div
								class="flex h-6 shrink-0 items-center justify-between gap-2 border-b border-[var(--gt-border)] bg-[var(--gt-panel)] px-2 text-[10px] {pane.id ===
								tab.activePaneId
									? 'text-[var(--gt-fg)]'
									: 'text-[var(--gt-muted)]'}"
							>
								<div class="flex min-w-0 items-center gap-1.5">
									<span
										class="shrink-0 font-medium tracking-wider text-[var(--gt-subtle)] uppercase"
									>
										{pane.kind === 'ssh' ? 'SSH' : 'Shell'}
									</span>
									<span class="truncate">{pane.title}</span>
								</div>
								<button
									type="button"
									class="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
									title="Close pane"
									aria-label="Close pane"
									onpointerdown={(event) => event.stopPropagation()}
									onclick={(event) => {
										event.stopPropagation();
										tabStore.closePane(pane.id);
									}}
								>
									<X size={11} />
								</button>
							</div>
						{/if}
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
