import type { TerminalController } from '$lib/composables/terminal.svelte';

const controllers = new Map<string, TerminalController>();

export function registerTerminal(paneId: string, controller: TerminalController): () => void {
	controllers.set(paneId, controller);
	return () => {
		if (controllers.get(paneId) === controller) controllers.delete(paneId);
	};
}

export function terminalForPane(paneId: string | undefined): TerminalController | undefined {
	return paneId ? controllers.get(paneId) : undefined;
}
