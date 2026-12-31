<script lang="ts">
	import { Minus, Plus, Undo2 } from '@lucide/svelte';
	import type { GitChangedFile } from '$lib/@services/git';
	import { gitStore } from '$lib/stores/git.svelte';
	import { dirName, fileName, statusTone } from './format';

	let {
		file,
		staged,
		busy,
		ondiscard
	}: {
		file: GitChangedFile;
		staged: boolean;
		busy: string | null;
		ondiscard: (file: GitChangedFile) => void;
	} = $props();
</script>

<div class="group flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-[var(--gt-elevated)]">
	<button
		type="button"
		class="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
		title={file.path}
		onclick={() => gitStore.showFileDiff(file, staged)}
	>
		<span class="w-3 shrink-0 text-center text-[10px] font-semibold {statusTone(file.statusLabel)}">
			{file.statusLabel.charAt(0)}
		</span>
		<span class="min-w-0 flex-1 truncate text-[11px] text-[var(--gt-fg)]">
			{fileName(file.path)}
		</span>
		{#if dirName(file.path)}
			<span class="max-w-20 shrink-0 truncate text-[10px] text-[var(--gt-subtle)]">
				{dirName(file.path)}
			</span>
		{/if}
	</button>
	<div
		class="flex shrink-0 items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100"
	>
		{#if staged}
			<button
				type="button"
				class="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-border-strong)] hover:text-[var(--gt-fg)] disabled:cursor-not-allowed disabled:opacity-40"
				title="Unstage"
				aria-label="Unstage {file.path}"
				disabled={busy !== null}
				onclick={() => gitStore.unstage([file.path])}
			>
				<Minus size={11} />
			</button>
		{:else}
			<button
				type="button"
				class="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-danger-soft)] hover:text-[var(--gt-danger)] disabled:cursor-not-allowed disabled:opacity-40"
				title={file.untracked ? 'Delete untracked file' : 'Discard changes'}
				aria-label="Discard {file.path}"
				disabled={busy !== null}
				onclick={() => ondiscard(file)}
			>
				<Undo2 size={11} />
			</button>
			<button
				type="button"
				class="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)] disabled:cursor-not-allowed disabled:opacity-40"
				title="Stage"
				aria-label="Stage {file.path}"
				disabled={busy !== null}
				onclick={() => gitStore.stage([file.path])}
			>
				<Plus size={11} />
			</button>
		{/if}
	</div>
</div>
