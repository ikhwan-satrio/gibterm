<script lang="ts">
	import { cwdStore } from '$lib/stores/cwd.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';
</script>

<footer
	class="flex h-6 shrink-0 items-center justify-between border-t border-[var(--gt-border)] bg-[var(--gt-panel)] px-3 text-[10px] text-[var(--gt-muted)]"
>
	<span class="truncate">{cwdStore.cwd}</span>
	<span class="flex items-center gap-3">
		{#if tabStore.activePane}
			<span class="truncate text-[var(--gt-muted)]">
				<span class="text-[var(--gt-subtle)]">
					{tabStore.activePane.kind === 'ssh'
						? 'SSH'
						: tabStore.activePane.kind === 'editor'
							? 'Editor'
							: 'Shell'}
				</span>
				· {tabStore.activePane.title}
			</span>
		{/if}
		<span>{tabStore.tabs.length} {tabStore.tabs.length === 1 ? 'tab' : 'tabs'}</span>
		{#if (tabStore.activeTab?.panes.length ?? 0) > 1}
			<span>{tabStore.activeTab?.panes.length} panes</span>
		{/if}
		<span class="text-[var(--gt-subtle)]">Gibterm</span>
	</span>
</footer>
