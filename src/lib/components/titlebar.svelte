<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Columns2,
		Copy,
		FileText,
		Keyboard,
		Minus,
		PanelLeft,
		PanelRightClose,
		Plus,
		Rows2,
		Server,
		Settings,
		Smile,
		Square,
		Terminal,
		X
	} from '@lucide/svelte';
	import { getCurrentWindow } from '@tauri-apps/api/window';
	import { activePaneOf, tabStore } from '$lib/stores/tabs.svelte';
	import { openSettingsWindow } from '$lib/workbench/actions';

	let {
		sidebarOpen = true,
		onToggleSidebar,
		onOpenSsh,
		onOpenEmoji,
		onOpenKeybinds
	}: {
		sidebarOpen?: boolean;
		onToggleSidebar?: () => void;
		onOpenSsh?: () => void;
		onOpenEmoji?: () => void;
		onOpenKeybinds?: () => void;
	} = $props();

	let maximized = $state(false);
	const activeTab = $derived(tabStore.activeTab);
	const activePane = $derived(tabStore.activePane);
	const canSplit = $derived(activePane !== undefined && activePane.kind !== 'editor');
	const canClosePane = $derived((activeTab?.panes.length ?? 0) > 1);

	onMount(() => {
		const win = getCurrentWindow();
		win
			.isMaximized()
			.then((value) => (maximized = value))
			.catch(() => {});
	});

	async function handleMinimize() {
		await getCurrentWindow().minimize();
	}

	async function handleMaximize() {
		const win = getCurrentWindow();
		if (maximized) {
			await win.unmaximize();
		} else {
			await win.maximize();
		}
		maximized = !maximized;
	}

	async function handleClose() {
		await getCurrentWindow().close();
	}

	function openSettings() {
		openSettingsWindow();
	}
</script>

<header
	class="flex h-11 shrink-0 items-center gap-1 border-b border-[var(--gt-border)] bg-[var(--gt-panel)] px-2 select-none"
	data-tauri-drag-region
>
	<button
		class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors {sidebarOpen
			? 'text-[var(--gt-fg)] hover:bg-[var(--gt-elevated)]'
			: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
		title="Toggle sidebar"
		onclick={onToggleSidebar}
	>
		<PanelLeft size={15} />
	</button>

	<div
		class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden"
		data-tauri-drag-region
	>
		{#each tabStore.tabs as tab (tab.id)}
			{@const pane = activePaneOf(tab)}
			<div
				class="group flex h-8 max-w-48 min-w-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors {tab.active
					? 'border-[var(--gt-border)] bg-[var(--gt-bg)] text-[var(--gt-fg)] shadow-sm'
					: 'border-transparent text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
			>
				<button
					class="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
					onclick={() => tabStore.setActive(tab.id)}
				>
					{#if pane?.kind === 'editor'}
						<FileText
							size={12}
							class={tab.active ? 'text-[var(--gt-accent)]' : 'text-[var(--gt-subtle)]'}
						/>
					{:else if pane?.kind === 'ssh'}
						<Server
							size={12}
							class={tab.active ? 'text-[var(--gt-accent)]' : 'text-[var(--gt-subtle)]'}
						/>
					{:else}
						<Terminal
							size={12}
							class={tab.active ? 'text-[var(--gt-accent)]' : 'text-[var(--gt-subtle)]'}
						/>
					{/if}
					<span class="truncate">{pane?.title ?? 'Terminal'}</span>
				</button>
				<button
					class="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--gt-subtle)] opacity-0 transition-all hover:bg-[var(--gt-border-strong)] hover:text-[var(--gt-fg)] group-hover:opacity-100"
					title="Close tab"
					onclick={() => tabStore.closeTab(tab.id)}
				>
					<X size={11} />
				</button>
			</div>
		{/each}
		<button
			class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
			title="New tab"
			onclick={() => tabStore.addTab()}
		>
			<Plus size={15} />
		</button>
	</div>

	<div class="flex shrink-0 items-center gap-0.5">
		{#if canSplit}
			<button
				class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="Split right"
				aria-label="Split right"
				onclick={() => tabStore.splitActive('row')}
			>
				<Columns2 size={14} />
			</button>
			<button
				class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="Split down"
				aria-label="Split down"
				onclick={() => tabStore.splitActive('column')}
			>
				<Rows2 size={14} />
			</button>
			{#if canClosePane && activePane}
				<button
					class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close active pane"
					aria-label="Close active pane"
					onclick={() => tabStore.closePane(activePane.id)}
				>
					<PanelRightClose size={14} />
				</button>
			{/if}
		{/if}
		{#if onOpenSsh}
			<button
				class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="New SSH connection"
				aria-label="New SSH connection"
				onclick={onOpenSsh}
			>
				<Server size={14} />
			</button>
		{/if}
		{#if onOpenEmoji}
			<button
				class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="Emoji picker (Ctrl+Shift+E)"
				aria-label="Emoji picker"
				onclick={onOpenEmoji}
			>
				<Smile size={14} />
			</button>
		{/if}
		{#if onOpenKeybinds}
			<button
				class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
				title="Keyboard shortcuts (Ctrl+/)"
				aria-label="Keyboard shortcuts"
				onclick={onOpenKeybinds}
			>
				<Keyboard size={14} />
			</button>
		{/if}
		<button
			class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
			title="Settings (Ctrl+,)"
			onclick={openSettings}
		>
			<Settings size={14} />
		</button>
		<div class="mx-1 h-5 w-px bg-[var(--gt-border)]"></div>
		<button
			class="flex h-7 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
			title="Minimize"
			onclick={handleMinimize}
		>
			<Minus size={14} />
		</button>
		<button
			class="flex h-7 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
			title={maximized ? 'Restore' : 'Maximize'}
			onclick={handleMaximize}
		>
			{#if maximized}
				<Copy size={12} />
			{:else}
				<Square size={12} />
			{/if}
		</button>
		<button
			class="flex h-7 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-danger)] hover:text-white"
			title="Close"
			onclick={handleClose}
		>
			<X size={14} />
		</button>
	</div>
</header>
