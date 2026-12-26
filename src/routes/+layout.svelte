<script lang="ts">
	import './layout.css';
	import { onMount, tick } from 'svelte';
	import { getCurrentWindow } from '@tauri-apps/api/window';
	import { settingsStore } from '$lib/stores/settings.svelte';

	let { children } = $props();

	onMount(async () => {
		await settingsStore.init();
		await tick();
		requestAnimationFrame(() => {
			getCurrentWindow()
				.show()
				.catch(() => {});
		});
	});
</script>

{@render children()}
