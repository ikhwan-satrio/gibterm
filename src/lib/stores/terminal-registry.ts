import type { TerminalController } from '$lib/composables/terminal.svelte';

const controllers = new Map<string, TerminalController>();

export function registerTerminal(tabId: string, controller: TerminalController): () => void {
	controllers.set(tabId, controller);
	return () => {
		if (controllers.get(tabId) === controller) controllers.delete(tabId);
	};
}

export function terminalForTab(tabId: string | undefined): TerminalController | undefined {
	return tabId ? controllers.get(tabId) : undefined;
}
