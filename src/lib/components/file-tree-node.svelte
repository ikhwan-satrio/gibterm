<script lang="ts">
	import {
		ChevronRight,
		ChevronDown,
		Ellipsis,
		Pencil,
		Trash2,
		Copy,
		Scissors,
		Clipboard
	} from '@lucide/svelte';
	import { cwdStore, type TreeNode } from '$lib/stores/cwd.svelte';
	import FileTreeNode from '$lib/components/file-tree-node.svelte';
	import Dialog from '$lib/components/ui/dialog.svelte';
	import { invoke } from '@tauri-apps/api/core';
	import { tabStore, type EditorLaunch } from '$lib/stores/tabs.svelte';
	import { previewStore } from '$lib/stores/preview.svelte';
	import { isImageFile } from '$lib/file-types';
	import { resolveFileIcon } from '$lib/file-icons';
	import { settingsStore } from '$lib/stores/settings.svelte';

	let { node, depth = 0 }: { node: TreeNode; depth?: number } = $props();

	const fileIcon = $derived(resolveFileIcon(node.entry.name, node.entry.kind, node.expanded));
	const useNerdIcons = $derived(settingsStore.settings.fileIconStyle === 'nerd');

	let showMenu = $state(false);
	let showDeleteDialog = $state(false);
	let showRenameDialog = $state(false);
	let renameValue = $state('');
	let menuPos = $state({ x: 0, y: 0 });

	async function handleClick() {
		if (node.entry.kind === 'dir') {
			await cwdStore.toggleDir(node);
		}
	}

	async function handleDoubleClick(e: MouseEvent) {
		if (node.entry.kind !== 'file') return;
		e.stopPropagation();
		if (isImageFile(node.entry.name)) {
			await previewStore.open(node.path, node.entry.name);
			return;
		}
		try {
			const launch = await invoke<EditorLaunch>('fs_editor_command', {
				path: node.path,
				workspace: { kind: 'local' }
			});
			tabStore.addEditorTab(launch);
		} catch (err) {
			console.error('Failed to open in editor:', err);
		}
	}

	function handleContextMenu(e: MouseEvent | KeyboardEvent) {
		e.preventDefault();
		e.stopPropagation();
		if ('clientX' in e) {
			menuPos = { x: e.clientX, y: e.clientY };
		}
		showMenu = true;
	}

	function closeMenu() {
		showMenu = false;
	}

	function handleDelete() {
		closeMenu();
		showDeleteDialog = true;
	}

	async function confirmDelete() {
		await cwdStore.delete(node.path);
	}

	function handleCopy() {
		closeMenu();
		cwdStore.copy([node.path]);
	}

	function handleCut() {
		closeMenu();
		cwdStore.cut([node.path]);
	}

	async function handlePaste() {
		closeMenu();
		await cwdStore.pasteClipboard();
	}

	function handleRename() {
		closeMenu();
		renameValue = node.entry.name;
		showRenameDialog = true;
	}

	async function confirmRename() {
		const parent = node.path.substring(0, node.path.lastIndexOf('/'));
		const newPath = `${parent}/${renameValue}`;
		if (newPath !== node.path) {
			await cwdStore.rename(node.path, newPath);
		}
	}
</script>

<div>
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="group flex h-6 w-full cursor-pointer items-center gap-1 rounded-md pr-1.5 text-left text-[11px] text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
		style="padding-left: {depth * 12 + 6}px"
		role="treeitem"
		aria-selected="false"
		aria-expanded={node.entry.kind === 'dir' ? node.expanded : undefined}
		tabindex="-1"
		onclick={handleClick}
		ondblclick={handleDoubleClick}
		oncontextmenu={handleContextMenu}
		onkeydown={(e) => {
			if (e.key === 'Enter' || e.key === ' ') handleClick();
		}}
	>
		{#if node.entry.kind === 'dir'}
			<button
				class="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--gt-subtle)] hover:text-[var(--gt-fg)]"
				aria-label={node.expanded ? 'Collapse folder' : 'Expand folder'}
				onclick={(e) => {
					e.stopPropagation();
					handleClick();
				}}
			>
				{#if node.expanded}
					<ChevronDown size={11} />
				{:else}
					<ChevronRight size={11} />
				{/if}
			</button>
		{:else}
			<span class="w-4 shrink-0"></span>
		{/if}
		<span class="flex h-4 w-4 shrink-0 items-center justify-center">
			{#if useNerdIcons}
				<span
					class="text-[14px] leading-none"
					style="color: {fileIcon.color}; font-family: var(--gt-nerd-font)"
				>
					{fileIcon.nerd}
				</span>
			{:else}
				{@const Icon = fileIcon.lucide}
				<Icon size={13} style="color: {fileIcon.color}" />
			{/if}
		</span>
		<span class="min-w-0 flex-1 truncate">{node.entry.name}</span>
		<button
			class="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--gt-subtle)] opacity-0 transition-all group-hover:opacity-100 hover:bg-[var(--gt-border-strong)] hover:text-[var(--gt-fg)]"
			aria-label="File actions"
			onclick={(e) => {
				e.stopPropagation();
				handleContextMenu(e);
			}}
		>
			<Ellipsis size={11} />
		</button>
	</div>

	{#if node.expanded && node.children.length > 0}
		<div role="group">
			{#each node.children as child (child.path)}
				<FileTreeNode node={child} depth={depth + 1} />
			{/each}
		</div>
	{/if}
</div>

<!-- Context Menu -->
{#if showMenu}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="fixed inset-0 z-50" onclick={closeMenu} onkeydown={() => {}}>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="absolute min-w-[150px] rounded-lg border border-[var(--gt-border)] bg-[var(--gt-elevated)] py-1 shadow-2xl"
			style="left: {menuPos.x}px; top: {menuPos.y}px"
			onclick={(e) => e.stopPropagation()}
			onkeydown={() => {}}
		>
			<button
				class="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-xs text-[var(--gt-fg)] transition-colors hover:bg-[var(--gt-panel)]"
				onclick={handleRename}
			>
				<Pencil size={12} />
				Rename
			</button>
			<button
				class="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-xs text-[var(--gt-fg)] transition-colors hover:bg-[var(--gt-panel)]"
				onclick={handleCopy}
			>
				<Copy size={12} />
				Copy
			</button>
			<button
				class="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-xs text-[var(--gt-fg)] transition-colors hover:bg-[var(--gt-panel)]"
				onclick={handleCut}
			>
				<Scissors size={12} />
				Cut
			</button>
			{#if cwdStore.hasClipboard}
				<button
					class="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-xs text-[var(--gt-fg)] transition-colors hover:bg-[var(--gt-panel)]"
					onclick={handlePaste}
				>
					<Clipboard size={12} />
					Paste
				</button>
			{/if}
			<div class="my-1 border-t border-[var(--gt-border)]"></div>
			<button
				class="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-xs text-[var(--gt-danger)] transition-colors hover:bg-[var(--gt-danger-soft)]"
				onclick={handleDelete}
			>
				<Trash2 size={12} />
				Delete
			</button>
		</div>
	</div>
{/if}

<!-- Delete Dialog -->
<Dialog
	bind:open={showDeleteDialog}
	title="Delete {node.entry.name}"
	description="Are you sure you want to delete this {node.entry
		.kind}? This action cannot be undone."
	confirmLabel="Delete"
	destructive
	onconfirm={confirmDelete}
/>

<!-- Rename Dialog -->
<Dialog
	bind:open={showRenameDialog}
	title="Rename {node.entry.name}"
	description="Enter a new name for this {node.entry.kind}."
	confirmLabel="Rename"
	onconfirm={confirmRename}
>
	<input
		type="text"
		bind:value={renameValue}
		class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors focus:border-[var(--gt-accent-border)]"
		onkeydown={(e) => {
			if (e.key === 'Enter') confirmRename();
		}}
	/>
</Dialog>
