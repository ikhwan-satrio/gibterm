<script lang="ts">
	import { Activity, Check, CircleAlert, LoaderCircle } from '@lucide/svelte';
	import { gitStore } from '$lib/stores/git.svelte';
	import { clockTime } from './format';
</script>

<div class="p-1.5">
	{#if gitStore.activities.length === 0}
		<div class="flex flex-col items-center gap-1.5 px-3 py-6 text-center">
			<Activity size={18} class="text-[var(--gt-subtle)]" />
			<p class="text-[11px] text-[var(--gt-muted)]">No Git actions yet</p>
			<p class="text-[10px] text-[var(--gt-subtle)]">
				Actions you run from GibTerm appear here with their result.
			</p>
		</div>
	{:else}
		<div class="space-y-1">
			{#each gitStore.activities as activity (activity.id)}
				<div class="rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-2 py-1.5">
					<div class="flex items-center gap-1.5">
						{#if activity.status === 'running'}
							<LoaderCircle size={11} class="shrink-0 animate-spin text-[var(--gt-accent)]" />
						{:else if activity.status === 'error'}
							<CircleAlert size={11} class="shrink-0 text-[var(--gt-danger)]" />
						{:else}
							<Check size={11} class="shrink-0 text-[#3fb950]" />
						{/if}
						<span class="shrink-0 text-[11px] font-medium text-[var(--gt-fg)]">
							{activity.label}
						</span>
						{#if activity.branch}
							<span class="min-w-0 truncate text-[9px] text-[var(--gt-subtle)]">
								{activity.branch}
							</span>
						{/if}
						<span class="ml-auto shrink-0 text-[9px] text-[var(--gt-subtle)]">
							{clockTime(activity.timestamp)}
						</span>
					</div>
					{#if activity.detail}
						<p class="mt-1 truncate text-[10px] text-[var(--gt-muted)]" title={activity.detail}>
							{activity.detail}
						</p>
					{/if}
					{#if activity.output}
						<p
							class="mt-1 max-h-24 overflow-y-auto font-mono text-[10px] break-words whitespace-pre-wrap {activity.status ===
							'error'
								? 'rounded bg-[var(--gt-danger-soft)] px-1.5 py-1 text-[var(--gt-fg)]'
								: 'text-[var(--gt-muted)]'}"
						>
							{activity.output}
						</p>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
