import type { Terminal } from '@xterm/xterm';

export interface KeyHandlerOptions {
	onVisualKey?: (event: KeyboardEvent) => boolean;
}

export function createKeyHandler(term: Terminal, options: KeyHandlerOptions = {}) {
	return (event: KeyboardEvent): boolean => {
		if (event.type !== 'keydown') return true;

		if (options.onVisualKey?.(event)) return false;

		if (
			event.ctrlKey &&
			!event.altKey &&
			!event.metaKey &&
			!event.shiftKey &&
			(event.key === 'Backspace' || event.code === 'Backspace')
		) {
			event.preventDefault();
			term.input('\x17');
			return false;
		}

		if (event.ctrlKey && (event.key === 'v' || event.key === 'V')) {
			pasteFromClipboard(term);
			return false;
		}

		if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'c') {
			copySelection(term);
			return false;
		}

		return true;
	};
}

function pasteFromClipboard(term: Terminal): void {
	navigator.clipboard
		.readText()
		.then((text) => {
			if (text) term.paste(text);
		})
		.catch(() => {});
}

function copySelection(term: Terminal): void {
	const selection = term.getSelection();
	if (selection) {
		navigator.clipboard.writeText(selection).catch(() => {});
		term.clearSelection();
	}
}
