<script lang="ts">
	import { useTerminal } from '$lib/composables/terminal.svelte';
	import { tabStore } from '$lib/stores/tabs.svelte';

	let { tabId, onCwdChange }: { tabId: string; onCwdChange?: (cwd: string) => void } = $props();

	let containerRef = $state<HTMLDivElement>();

	useTerminal(() => containerRef, {
		onCwdChange: (cwd) => {
			tabStore.updateCwd(tabId, cwd);
			onCwdChange?.(cwd);
		}
	});
</script>

<div class="terminal-surface h-full w-full" bind:this={containerRef}></div>
