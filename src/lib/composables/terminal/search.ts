import type { ISearchOptions } from '@xterm/addon-search';
import type { TerminalInstance } from '../xterm';
import type { TerminalUiState } from './types';

const SEARCH_DECORATIONS: NonNullable<ISearchOptions['decorations']> = {
	matchBackground: '#264f78',
	matchBorder: '#58a6ff',
	matchOverviewRuler: '#58a6ff',
	activeMatchBackground: '#b45309',
	activeMatchBorder: '#f2cc60',
	activeMatchColorOverviewRuler: '#f2cc60'
};

export interface TerminalSearchController {
	open(): void;
	close(): void;
	setQuery(query: string): void;
	toggleCase(): void;
	toggleRegex(): void;
	findNext(): void;
	findPrevious(): void;
	dispose(): void;
}

export function createTerminalSearch(
	getInstance: () => TerminalInstance | null,
	ui: TerminalUiState,
	canFocus: () => boolean
): TerminalSearchController {
	let timer: ReturnType<typeof setTimeout> | undefined;

	function options(): ISearchOptions {
		return {
			caseSensitive: ui.searchCaseSensitive,
			regex: ui.searchRegex,
			decorations: SEARCH_DECORATIONS
		};
	}

	function cancel() {
		if (timer) {
			clearTimeout(timer);
			timer = undefined;
		}
	}

	function clearHighlights() {
		ui.searchResultIndex = -1;
		ui.searchResultCount = 0;
		getInstance()?.searchAddon.clearDecorations();
	}

	function run() {
		const addon = getInstance()?.searchAddon;
		if (!addon || !ui.searchOpen) return;
		ui.searchResultIndex = -1;
		ui.searchResultCount = 0;
		if (!ui.searchQuery) {
			addon.clearDecorations();
			return;
		}
		try {
			addon.findNext(ui.searchQuery, options());
		} catch {
			addon.clearDecorations();
			ui.searchResultIndex = -1;
			ui.searchResultCount = 0;
		}
	}

	function schedule(delay = 90) {
		cancel();
		timer = setTimeout(() => {
			timer = undefined;
			run();
		}, delay);
	}

	function open() {
		if (!getInstance()) return;
		ui.searchOpen = true;
		ui.searchFocusToken++;
		if (ui.searchQuery) schedule(0);
		else clearHighlights();
	}

	function close() {
		if (!ui.searchOpen) return;
		ui.searchOpen = false;
		cancel();
		clearHighlights();
		if (canFocus()) getInstance()?.term.focus();
	}

	function setQuery(query: string) {
		ui.searchQuery = query;
		if (!query) {
			cancel();
			clearHighlights();
			return;
		}
		schedule();
	}

	function findNext() {
		const instance = getInstance();
		if (!instance || !ui.searchOpen || !ui.searchQuery) return;
		cancel();
		try {
			instance.searchAddon.findNext(ui.searchQuery, options());
		} catch {
			instance.searchAddon.clearDecorations();
			ui.searchResultIndex = -1;
			ui.searchResultCount = 0;
		}
	}

	function findPrevious() {
		const instance = getInstance();
		if (!instance || !ui.searchOpen || !ui.searchQuery) return;
		cancel();
		try {
			instance.searchAddon.findPrevious(ui.searchQuery, options());
		} catch {
			instance.searchAddon.clearDecorations();
			ui.searchResultIndex = -1;
			ui.searchResultCount = 0;
		}
	}

	return {
		open,
		close,
		setQuery,
		toggleCase: () => {
			ui.searchCaseSensitive = !ui.searchCaseSensitive;
			schedule(0);
		},
		toggleRegex: () => {
			ui.searchRegex = !ui.searchRegex;
			schedule(0);
		},
		findNext,
		findPrevious,
		dispose: cancel
	};
}
