<script lang="ts">
	import { Check, LoaderCircle } from '@lucide/svelte';
	import type { GitChangedFile } from '$lib/@services/git';
	import { gitStore } from '$lib/stores/git.svelte';
	import Dialog from '$lib/components/ui/dialog.svelte';
	import GitChangedRow from './git-changed-row.svelte';

	let message = $state('');
	let discardTarget = $state<GitChangedFile | null>(null);
	let discardOpen = $state(false);

	const busy = $derived(gitStore.busyAction);

	async function handleCommit() {
		if (!message.trim() || gitStore.stagedFiles.length === 0) return;
		const ok = await gitStore.commit(message);
		if (ok) message = '';
	}

	function askDiscard(file: GitChangedFile) {
		discardTarget = file;
		discardOpen = true;
	}

	async function confirmDiscard() {
		const target = discardTarget;
		discardTarget = null;
		if (!target) return;
		await gitStore.discard([{ path: target.path, untracked: target.untracked }]);
	}
</script>

<div class="space-y-3 p-2.5">
	<div class="space-y-1.5">
		<textarea
			bind:value={message}
			rows="2"
			placeholder="Commit message"
			aria-label="Commit message"
			class="w-full resize-none rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-2 py-1.5 text-[11px] text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
			onkeydown={(event) => {
				if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
					event.preventDefault();
					void handleCommit();
				}
			}}></textarea>
		<div class="flex items-center gap-2">
			<span class="text-[10px] text-[var(--gt-subtle)]">
				{gitStore.stagedFiles.length} staged
			</span>
			<button
				type="button"
				class="ml-auto flex h-6 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--gt-accent)] px-2 text-[10px] font-medium text-[var(--gt-accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
				disabled={!message.trim() || gitStore.stagedFiles.length === 0 || busy !== null}
				onclick={() => handleCommit()}
			>
				{#if busy === 'commit'}
					<LoaderCircle size={11} class="animate-spin" />
				{:else}
					<Check size={11} />
				{/if}
				Commit
			</button>
		</div>
	</div>

	{#if gitStore.stagedFiles.length > 0}
		<section class="space-y-0.5">
			<h3 class="px-1 text-[9px] font-semibold tracking-wider text-[var(--gt-subtle)] uppercase">
				Staged Changes
			</h3>
			{#each gitStore.stagedFiles as file (file.path)}
				<GitChangedRow {file} staged {busy} ondiscard={askDiscard} />
			{/each}
		</section>
	{/if}

	{#if gitStore.unstagedFiles.length > 0}
		<section class="space-y-0.5">
			<h3 class="px-1 text-[9px] font-semibold tracking-wider text-[var(--gt-subtle)] uppercase">
				Changes
			</h3>
			{#each gitStore.unstagedFiles as file (file.path)}
				<GitChangedRow {file} staged={false} {busy} ondiscard={askDiscard} />
			{/each}
		</section>
	{/if}

	{#if gitStore.changedCount === 0}
		<div class="flex flex-col items-center gap-1.5 px-2 py-6 text-center">
			<Check size={18} class="text-[#3fb950]" />
			<p class="text-[11px] text-[var(--gt-muted)]">Working tree clean</p>
		</div>
	{/if}

	{#if gitStore.status?.truncated}
		<p class="px-1 text-[10px] text-[#d29922]">Too many changes — list truncated.</p>
	{/if}
</div>

<Dialog
	bind:open={discardOpen}
	title={discardTarget?.untracked ? 'Delete untracked file?' : 'Discard changes?'}
	description={discardTarget?.untracked
		? `This will permanently delete ${discardTarget.path}.`
		: `This will discard unstaged changes to ${discardTarget?.path ?? 'this file'}.`}
	confirmLabel={discardTarget?.untracked ? 'Delete' : 'Discard'}
	destructive
	onconfirm={confirmDiscard}
/>
