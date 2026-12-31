<script lang="ts">
	import FileTree from '$lib/components/file-tree.svelte';
	import { togglesStore } from '$lib/stores/toggle-state.svelte';

	let resizing = $state(false);
	let resizeStartX = 0;
	let resizeStartWidth = 0;

	function startResize(event: PointerEvent) {
		if (event.button !== 0) return;
		event.preventDefault();
		resizing = true;
		resizeStartX = event.clientX;
		resizeStartWidth = togglesStore.sidebarWidth;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function moveResize(event: PointerEvent) {
		if (!resizing) return;
		togglesStore.setSidebarWidth(resizeStartWidth + event.clientX - resizeStartX);
	}

	function stopResize(event: PointerEvent) {
		if (!resizing) return;
		resizing = false;
		const handle = event.currentTarget as HTMLElement;
		if (handle.hasPointerCapture(event.pointerId)) {
			handle.releasePointerCapture(event.pointerId);
		}
	}

	function resizeWithKeyboard(event: KeyboardEvent) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		const step = event.shiftKey ? 32 : 16;
		const delta = event.key === 'ArrowLeft' ? -step : step;
		togglesStore.setSidebarWidth(togglesStore.sidebarWidth + delta);
	}
</script>

<div
	class="shrink-0 overflow-hidden {resizing ? '' : 'transition-[width] duration-200 ease-out'}"
	style:width={togglesStore.sidebarOpen ? `${togglesStore.sidebarWidth}px` : '0px'}
>
	<div class="h-full min-w-0" style:width={`${togglesStore.sidebarWidth}px`}>
		<FileTree />
	</div>
</div>

{#if togglesStore.sidebarOpen}
	<button
		type="button"
		aria-label="Resize sidebar"
		title="Drag to resize (arrow keys also work)"
		class="group relative z-10 flex w-1.5 shrink-0 cursor-col-resize touch-none items-stretch justify-center outline-none"
		onpointerdown={startResize}
		onpointermove={moveResize}
		onpointerup={stopResize}
		onpointercancel={stopResize}
		onkeydown={resizeWithKeyboard}
	>
		<span
			class="my-1.5 w-px rounded-full transition-colors {resizing
				? 'bg-[var(--gt-accent)]'
				: 'bg-transparent group-hover:bg-[var(--gt-accent)] group-focus-visible:bg-[var(--gt-accent)]'}"
		></span>
	</button>
{/if}
