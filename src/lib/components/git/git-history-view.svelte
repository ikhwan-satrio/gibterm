<script lang="ts">
	import { onMount } from 'svelte';
	import { LoaderCircle } from '@lucide/svelte';
	import { gitStore } from '$lib/stores/git.svelte';
	import { relativeTime } from './format';

	onMount(() => {
		if (gitStore.log.length === 0 && !gitStore.logLoading) void gitStore.loadLog();
	});
</script>

<div class="p-1.5">
	{#if gitStore.logLoading && gitStore.log.length === 0}
		<div class="flex items-center justify-center gap-2 py-6 text-[10px] text-[var(--gt-muted)]">
			<LoaderCircle size={11} class="animate-spin" />
			Loading commits…
		</div>
	{:else if gitStore.log.length === 0}
		<div class="px-2 py-6 text-center text-[10px] text-[var(--gt-muted)]">No commits yet</div>
	{:else}
		<div class="space-y-0.5">
			{#each gitStore.log as entry (entry.sha)}
				<button
					type="button"
					class="flex w-full cursor-pointer flex-col gap-0.5 rounded-md px-1.5 py-1.5 text-left hover:bg-[var(--gt-elevated)]"
					title={entry.sha}
					onclick={() => gitStore.showCommitDiff(entry)}
				>
					<span class="truncate text-[11px] text-[var(--gt-fg)]">{entry.subject}</span>
					<span class="flex items-center gap-2 text-[10px] text-[var(--gt-subtle)]">
						<span class="font-mono">{entry.shortSha}</span>
						<span class="truncate">{entry.author}</span>
						<span class="ml-auto shrink-0">{relativeTime(entry.timestampSecs)}</span>
					</span>
				</button>
			{/each}
		</div>
	{/if}
</div>
