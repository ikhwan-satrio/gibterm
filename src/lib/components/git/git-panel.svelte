<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Activity,
		ArrowDown,
		ArrowUp,
		Check,
		ChevronDown,
		CircleAlert,
		Download,
		GitBranch,
		GitCommitHorizontal,
		History,
		LoaderCircle,
		RefreshCw,
		X
	} from '@lucide/svelte';
	import { gitStore } from '$lib/stores/git.svelte';
	import GitActivityView from './git-activity-view.svelte';
	import GitChangesView from './git-changes-view.svelte';
	import GitDiffDialog from './git-diff-dialog.svelte';
	import GitHistoryView from './git-history-view.svelte';
	import { branchLabel } from './format';

	let view = $state<'changes' | 'history' | 'activity'>('changes');
	let branchMenuOpen = $state(false);

	const repo = $derived(gitStore.repo);
	const status = $derived(gitStore.status);
	const busy = $derived(gitStore.busyAction);

	onMount(() => {
		if (gitStore.cwd) void gitStore.refresh(true);
	});

	function toggleBranches() {
		branchMenuOpen = !branchMenuOpen;
		if (branchMenuOpen) void gitStore.loadBranches();
	}

	async function checkoutBranch(name: string) {
		branchMenuOpen = false;
		await gitStore.checkoutBranch(name);
	}
</script>

<div class="flex h-full min-h-0 w-full min-w-0 flex-col">
	<div class="min-h-0 flex-1 overflow-y-auto">
		{#if gitStore.loading && !status}
			<div
				class="flex items-center justify-center gap-2 px-4 py-10 text-[11px] text-[var(--gt-muted)]"
			>
				<LoaderCircle size={13} class="animate-spin" />
				Reading repository…
			</div>
		{:else if gitStore.error && !repo}
			<div class="mx-3 mt-3 rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] p-3">
				<div class="flex items-start gap-2">
					<CircleAlert size={13} class="mt-0.5 shrink-0 text-[var(--gt-danger)]" />
					<p class="min-w-0 flex-1 text-[11px] break-words text-[var(--gt-muted)]">
						{gitStore.error}
					</p>
				</div>
				<button
					type="button"
					class="mt-2 h-6 cursor-pointer rounded-md border border-[var(--gt-border)] px-2 text-[10px] text-[var(--gt-fg)] hover:bg-[var(--gt-elevated)]"
					onclick={() => gitStore.refresh(false)}
				>
					Retry
				</button>
			</div>
		{:else if !repo || !status}
			<div class="flex flex-col items-center gap-2 px-4 py-10 text-center">
				<GitBranch size={22} class="text-[var(--gt-subtle)]" />
				<p class="text-[11px] text-[var(--gt-muted)]">Not a Git repository</p>
				<p class="max-w-full truncate text-[10px] text-[var(--gt-subtle)]" title={gitStore.cwd}>
					{gitStore.cwd}
				</p>
				<button
					type="button"
					class="mt-1 h-6 cursor-pointer rounded-md border border-[var(--gt-border)] px-2 text-[10px] text-[var(--gt-fg)] hover:bg-[var(--gt-elevated)]"
					onclick={() => gitStore.refresh(false)}
				>
					Check again
				</button>
			</div>
		{:else}
			<div class="space-y-2 border-b border-[var(--gt-border)] p-2.5">
				<div class="flex items-center gap-1">
					<button
						type="button"
						class="flex h-6 min-w-0 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] text-[var(--gt-fg)] hover:bg-[var(--gt-elevated)]"
						title={repo.repoRoot}
						onclick={toggleBranches}
					>
						<GitBranch size={12} class="shrink-0 text-[var(--gt-accent)]" />
						<span class="truncate">{branchLabel(status)}</span>
						<ChevronDown
							size={11}
							class="shrink-0 text-[var(--gt-subtle)] transition-transform {branchMenuOpen
								? 'rotate-180'
								: ''}"
						/>
					</button>
					<div class="ml-auto flex shrink-0 items-center gap-0.5">
						<button
							type="button"
							class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)] disabled:cursor-not-allowed disabled:opacity-40"
							title="Refresh status"
							aria-label="Refresh status"
							disabled={gitStore.refreshing}
							onclick={() => gitStore.refresh(false)}
						>
							<RefreshCw size={11} class={gitStore.refreshing ? 'animate-spin' : ''} />
						</button>
						<button
							type="button"
							class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)] disabled:cursor-not-allowed disabled:opacity-40"
							title="Fetch"
							aria-label="Fetch"
							disabled={busy !== null}
							onclick={() => gitStore.fetch()}
						>
							{#if busy === 'fetch'}
								<LoaderCircle size={11} class="animate-spin" />
							{:else}
								<Download size={11} />
							{/if}
						</button>
						<button
							type="button"
							class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)] disabled:cursor-not-allowed disabled:opacity-40"
							title="Pull (fast-forward only)"
							aria-label="Pull"
							disabled={busy !== null || !status.upstream}
							onclick={() => gitStore.pull()}
						>
							{#if busy === 'pull'}
								<LoaderCircle size={11} class="animate-spin" />
							{:else}
								<ArrowDown size={11} />
							{/if}
						</button>
						<button
							type="button"
							class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)] disabled:cursor-not-allowed disabled:opacity-40"
							title="Push"
							aria-label="Push"
							disabled={busy !== null || !status.upstream}
							onclick={() => gitStore.push()}
						>
							{#if busy === 'push'}
								<LoaderCircle size={11} class="animate-spin" />
							{:else}
								<ArrowUp size={11} />
							{/if}
						</button>
					</div>
				</div>

				{#if status.upstream || status.ahead > 0 || status.behind > 0}
					<div class="flex items-center gap-2 px-1.5 text-[10px] text-[var(--gt-muted)]">
						{#if status.upstream}
							<span class="min-w-0 truncate">{status.upstream}</span>
						{/if}
						{#if status.ahead > 0}
							<span class="ml-auto flex shrink-0 items-center gap-0.5 text-[var(--gt-accent)]">
								<ArrowUp size={9} />{status.ahead}
							</span>
						{/if}
						{#if status.behind > 0}
							<span class="flex shrink-0 items-center gap-0.5 text-[#d29922]">
								<ArrowDown size={9} />{status.behind}
							</span>
						{/if}
					</div>
				{/if}

				{#if branchMenuOpen}
					<div
						class="overflow-hidden rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)]"
					>
						{#if gitStore.branchesLoading}
							<div
								class="flex items-center justify-center gap-2 py-3 text-[10px] text-[var(--gt-muted)]"
							>
								<LoaderCircle size={11} class="animate-spin" />
								Loading branches…
							</div>
						{:else if gitStore.branches.length === 0}
							<div class="px-2 py-3 text-center text-[10px] text-[var(--gt-muted)]">
								No local branches
							</div>
						{:else}
							<div class="max-h-40 overflow-y-auto p-1">
								{#each gitStore.branches as branch (branch.name)}
									<button
										type="button"
										class="flex w-full cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)] disabled:cursor-not-allowed disabled:opacity-60"
										title={branch.worktreePath ?? branch.name}
										disabled={branch.isHead || busy !== null}
										onclick={() => checkoutBranch(branch.name)}
									>
										{#if branch.isHead}
											<Check size={11} class="shrink-0 text-[var(--gt-accent)]" />
										{:else}
											<GitBranch size={11} class="shrink-0" />
										{/if}
										<span class="truncate">{branch.name}</span>
										{#if branch.kind === 'worktree'}
											<span class="ml-auto shrink-0 text-[9px] text-[var(--gt-subtle)]">
												worktree
											</span>
										{/if}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{/if}
			</div>

			{#if gitStore.actionError}
				<div
					class="mx-2.5 mt-2 flex items-start gap-1.5 rounded-lg border border-[rgba(248,81,73,0.35)] bg-[var(--gt-danger-soft)] px-2 py-1.5 text-[10px] text-[var(--gt-fg)]"
					role="alert"
				>
					<CircleAlert size={11} class="mt-0.5 shrink-0 text-[var(--gt-danger)]" />
					<p class="min-w-0 flex-1 break-words">{gitStore.actionError}</p>
					<button
						type="button"
						class="shrink-0 cursor-pointer text-[var(--gt-muted)] hover:text-[var(--gt-fg)]"
						title="Dismiss"
						aria-label="Dismiss error"
						onclick={() => gitStore.dismissActionError()}
					>
						<X size={11} />
					</button>
				</div>
			{/if}

			<div
				class="flex items-center gap-1 overflow-x-auto border-b border-[var(--gt-border)] px-2 py-5 scrollbar-none [&::-webkit-scrollbar]:hidden"
			>
				<button
					type="button"
					class="flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-1.5 py-2 text-[10px] font-medium whitespace-nowrap transition-colors {view ===
					'changes'
						? 'border-[var(--gt-accent)] text-[var(--gt-fg)]'
						: 'border-transparent text-[var(--gt-muted)] hover:text-[var(--gt-fg)]'}"
					onclick={() => (view = 'changes')}
				>
					<GitCommitHorizontal size={11} />
					Changes
					{#if gitStore.changedCount > 0}
						<span
							class="rounded-full bg-[var(--gt-accent-soft)] px-1.5 text-[9px] text-[var(--gt-accent)]"
						>
							{gitStore.changedCount}
						</span>
					{/if}
				</button>
				<button
					type="button"
					class="flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-1.5 py-2 text-[10px] font-medium whitespace-nowrap transition-colors {view ===
					'history'
						? 'border-[var(--gt-accent)] text-[var(--gt-fg)]'
						: 'border-transparent text-[var(--gt-muted)] hover:text-[var(--gt-fg)]'}"
					onclick={() => (view = 'history')}
				>
					<History size={11} />
					History
				</button>
				<button
					type="button"
					class="flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-1.5 py-2 text-[10px] font-medium whitespace-nowrap transition-colors {view ===
					'activity'
						? 'border-[var(--gt-accent)] text-[var(--gt-fg)]'
						: 'border-transparent text-[var(--gt-muted)] hover:text-[var(--gt-fg)]'}"
					onclick={() => (view = 'activity')}
				>
					<Activity size={11} />
					Activity
					{#if busy}
						<LoaderCircle size={10} class="animate-spin text-[var(--gt-accent)]" />
					{/if}
				</button>
			</div>

			{#if view === 'changes'}
				<GitChangesView />
			{:else if view === 'history'}
				<GitHistoryView />
			{:else}
				<GitActivityView />
			{/if}
		{/if}
	</div>

	<GitDiffDialog
		open={gitStore.diffOpen}
		title={gitStore.diffTitle}
		subtitle={gitStore.diffSubtitle}
		text={gitStore.diffText}
		loading={gitStore.diffLoading}
		isBinary={gitStore.diffIsBinary}
		truncated={gitStore.diffTruncated}
		onClose={() => gitStore.closeDiff()}
	/>
</div>
