<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import {
		Clipboard,
		FilePlus,
		FolderOpen,
		FolderPlus,
		GitBranch,
		RefreshCw,
		Search
	} from '@lucide/svelte';
	import { cwdStore } from '$lib/stores/cwd.svelte';
	import { gitStore } from '$lib/stores/git.svelte';
	import { togglesStore } from '$lib/stores/toggle-state.svelte';
	import FileTreeNode from '$lib/components/file-tree-node.svelte';
	import Dialog from '$lib/components/ui/dialog.svelte';

	let showNewFileDialog = $state(false);
	let showNewFolderDialog = $state(false);
	let newNameValue = $state('');
	let GitPanel = $state<Component | null>(null);

	$effect(() => {
		if (togglesStore.sidebarView === 'git' && !GitPanel) {
			void import('$lib/components/git/git-panel.svelte').then((module) => {
				GitPanel = module.default;
			});
		}
	});

	onMount(() => {
		void cwdStore.refresh();
	});

	function handleNewFile() {
		newNameValue = '';
		showNewFileDialog = true;
	}

	function handleNewFolder() {
		newNameValue = '';
		showNewFolderDialog = true;
	}

	async function confirmNewFile() {
		if (!newNameValue.trim()) return;
		const path = `${cwdStore.cwd}/${newNameValue.trim()}`;
		await cwdStore.createFile(path);
	}

	async function confirmNewFolder() {
		if (!newNameValue.trim()) return;
		const path = `${cwdStore.cwd}/${newNameValue.trim()}`;
		await cwdStore.createDir(path);
	}

	async function handlePaste() {
		await cwdStore.pasteClipboard();
	}

	function shortCwd(path: string): string {
		if (!path || path === '~') return '~';
		const parts = path.split('/').filter(Boolean);
		if (parts.length <= 2) return path;
		return `…/${parts.slice(-2).join('/')}`;
	}
</script>

<aside
	class="flex h-full w-full min-w-0 flex-col border-r border-[var(--gt-border)] bg-[var(--gt-sidebar)] text-[var(--gt-fg)]"
>
	<div
		class="flex h-9 shrink-0 items-center justify-between scrollbar-none gap-1 border-b border-[var(--gt-border)] px-2"
	>
		<div
			class="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden"
		>
			<button
				type="button"
				class="flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-[10px] font-medium whitespace-nowrap transition-colors {togglesStore.sidebarView ===
				'files'
					? 'bg-[var(--gt-elevated)] text-[var(--gt-fg)]'
					: 'text-[var(--gt-muted)] hover:text-[var(--gt-fg)]'}"
				onclick={() => togglesStore.setSidebarView('files')}
			>
				<FolderOpen
					size={12}
					class={togglesStore.sidebarView === 'files' ? 'text-[var(--gt-accent)]' : ''}
				/>
				Files
			</button>
			<button
				type="button"
				class="flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-[10px] font-medium whitespace-nowrap transition-colors {togglesStore.sidebarView ===
				'git'
					? 'bg-[var(--gt-elevated)] text-[var(--gt-fg)]'
					: 'text-[var(--gt-muted)] hover:text-[var(--gt-fg)]'}"
				onclick={() => togglesStore.setSidebarView('git')}
			>
				<GitBranch
					size={12}
					class={togglesStore.sidebarView === 'git' ? 'text-[var(--gt-accent)]' : ''}
				/>
				Git
				{#if gitStore.changedCount > 0}
					<span
						class="rounded-full bg-[var(--gt-accent-soft)] px-1.5 text-[9px] text-[var(--gt-accent)]"
					>
						{gitStore.changedCount}
					</span>
				{/if}
			</button>
		</div>
		{#if togglesStore.sidebarView === 'files'}
			<div class="flex shrink-0 items-center gap-0.5">
				{#if cwdStore.hasClipboard}
					<button
						class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
						title="Paste"
						onclick={handlePaste}
					>
						<Clipboard size={12} />
					</button>
				{/if}
				<button
					class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="New file"
					onclick={handleNewFile}
				>
					<FilePlus size={12} />
				</button>
				<button
					class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="New folder"
					onclick={handleNewFolder}
				>
					<FolderPlus size={12} />
				</button>
				<button
					class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Refresh"
					onclick={() => cwdStore.refresh()}
				>
					<RefreshCw size={12} />
				</button>
			</div>
		{/if}
	</div>

	{#if togglesStore.sidebarView === 'git'}
		{#if GitPanel}
			<GitPanel />
		{/if}
	{:else}
		<div class="px-3 pt-2 pb-2">
			<div
				class="flex items-center gap-1.5 rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-2 py-1.5 text-[10px] text-[var(--gt-muted)]"
				title={cwdStore.cwd}
			>
				<Search size={11} class="shrink-0 text-[var(--gt-subtle)]" />
				<span class="truncate">{shortCwd(cwdStore.cwd)}</span>
			</div>
		</div>

		<div class="flex-1 overflow-auto px-1.5 pb-2">
			{#if cwdStore.nodes.length === 0}
				<div class="flex flex-col items-center gap-2 px-4 py-10 text-center">
					<FolderOpen size={22} class="text-[var(--gt-subtle)]" />
					<p class="text-[11px] text-[var(--gt-muted)]">No files in this directory</p>
				</div>
			{:else}
				{#each cwdStore.nodes as node (node.path)}
					<FileTreeNode {node} />
				{/each}
			{/if}
		</div>
	{/if}
</aside>

<!-- New File Dialog -->
<Dialog
	bind:open={showNewFileDialog}
	title="New File"
	description="Enter a name for the new file."
	confirmLabel="Create"
	onconfirm={confirmNewFile}
>
	<input
		type="text"
		bind:value={newNameValue}
		placeholder="filename.txt"
		class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
		onkeydown={(e) => {
			if (e.key === 'Enter') confirmNewFile();
		}}
	/>
</Dialog>

<!-- New Folder Dialog -->
<Dialog
	bind:open={showNewFolderDialog}
	title="New Folder"
	description="Enter a name for the new folder."
	confirmLabel="Create"
	onconfirm={confirmNewFolder}
>
	<input
		type="text"
		bind:value={newNameValue}
		placeholder="folder-name"
		class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
		onkeydown={(e) => {
			if (e.key === 'Enter') confirmNewFolder();
		}}
	/>
</Dialog>
