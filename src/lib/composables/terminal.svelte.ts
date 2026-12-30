import { onMount } from 'svelte';
import type { Terminal } from '@xterm/xterm';
import type { ISearchOptions } from '@xterm/addon-search';
import { createTerminal, type TerminalInstance } from './xterm';
import { createKeyHandler } from './keyboard';
import { parseOsc7Cwd } from './osc7';
import { openPty, writeToPty, resizePty, closePty, type PtyCommand } from './pty';
import { settingsStore } from '$lib/stores/settings.svelte';

function hasOsc7(bytes: Uint8Array): boolean {
	for (let i = 0; i <= bytes.length - 4; i++) {
		if (
			bytes[i] === 0x1b &&
			bytes[i + 1] === 0x5d &&
			bytes[i + 2] === 0x37 &&
			bytes[i + 3] === 0x3b
		) {
			return true;
		}
	}
	return false;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export type VisualMode = 'line' | 'char';

export interface TerminalUiState {
	searchOpen: boolean;
	searchQuery: string;
	searchCaseSensitive: boolean;
	searchRegex: boolean;
	searchResultIndex: number;
	searchResultCount: number;
	searchFocusToken: number;
	visualMode: VisualMode | null;
	copied: boolean;
}

export interface TerminalController {
	ui: TerminalUiState;
	focus(): void;
	openSearch(): void;
	closeSearch(): void;
	setSearchQuery(query: string): void;
	toggleSearchCase(): void;
	toggleSearchRegex(): void;
	findNext(): void;
	findPrevious(): void;
	toggleVisual(): void;
	enterVisual(mode?: VisualMode): void;
	exitVisual(clearSelection?: boolean): void;
	copyVisual(): void;
}

export interface TerminalProps {
	cwd?: string;
	command?: PtyCommand | null;
	isActive?: () => boolean;
	onCwdChange?: (cwd: string) => void;
	onExit?: (code: number) => void;
}

interface VisualCursor {
	row: number;
	col: number;
}

interface VisualState {
	mode: VisualMode;
	anchor: VisualCursor;
	cursor: VisualCursor;
}

const SEARCH_DECORATIONS: NonNullable<ISearchOptions['decorations']> = {
	matchBackground: '#264f78',
	matchBorder: '#58a6ff',
	matchOverviewRuler: '#58a6ff',
	activeMatchBackground: '#b45309',
	activeMatchBorder: '#f2cc60',
	activeMatchColorOverviewRuler: '#f2cc60'
};

export function useTerminal(
	container: () => HTMLDivElement | undefined,
	{ cwd, command, isActive, onCwdChange, onExit }: TerminalProps = {}
): TerminalController {
	let instance: TerminalInstance | null = null;
	let ptyId: number | null = null;
	let disposed = false;
	let visual: VisualState | null = null;
	let copiedTimer: ReturnType<typeof setTimeout> | undefined;
	let searchResultsDisposable: { dispose(): void } | undefined;

	const ui = $state<TerminalUiState>({
		searchOpen: false,
		searchQuery: '',
		searchCaseSensitive: false,
		searchRegex: false,
		searchResultIndex: -1,
		searchResultCount: 0,
		searchFocusToken: 0,
		visualMode: null,
		copied: false
	});

	function searchOptions(): ISearchOptions {
		return {
			caseSensitive: ui.searchCaseSensitive,
			regex: ui.searchRegex,
			decorations: SEARCH_DECORATIONS
		};
	}

	function clearSearchHighlights() {
		ui.searchResultIndex = -1;
		ui.searchResultCount = 0;
		instance?.searchAddon.clearDecorations();
	}

	function refreshSearch() {
		const addon = instance?.searchAddon;
		if (!addon || !ui.searchOpen) return;
		addon.clearDecorations();
		ui.searchResultIndex = -1;
		ui.searchResultCount = 0;
		if (!ui.searchQuery) return;
		try {
			addon.findNext(ui.searchQuery, searchOptions());
		} catch {
			ui.searchResultIndex = -1;
			ui.searchResultCount = 0;
		}
	}

	function focus() {
		if (!instance) return;
		if (isActive?.()) instance.term.focus();
	}

	function openSearch() {
		if (!instance) return;
		if (visual) exitVisual(true);
		ui.searchOpen = true;
		ui.searchFocusToken++;
		if (ui.searchQuery) refreshSearch();
		else clearSearchHighlights();
	}

	function closeSearch() {
		if (!ui.searchOpen) return;
		ui.searchOpen = false;
		clearSearchHighlights();
		if (isActive?.()) instance?.term.focus();
	}

	function setSearchQuery(query: string) {
		ui.searchQuery = query;
		refreshSearch();
	}

	function toggleSearchCase() {
		ui.searchCaseSensitive = !ui.searchCaseSensitive;
		refreshSearch();
	}

	function toggleSearchRegex() {
		ui.searchRegex = !ui.searchRegex;
		refreshSearch();
	}

	function findNext() {
		if (!instance || !ui.searchOpen || !ui.searchQuery) return;
		try {
			instance.searchAddon.findNext(ui.searchQuery, searchOptions());
		} catch {
			ui.searchResultIndex = -1;
			ui.searchResultCount = 0;
		}
	}

	function findPrevious() {
		if (!instance || !ui.searchOpen || !ui.searchQuery) return;
		try {
			instance.searchAddon.findPrevious(ui.searchQuery, searchOptions());
		} catch {
			ui.searchResultIndex = -1;
			ui.searchResultCount = 0;
		}
	}

	function maxColAt(term: Terminal, row: number): number {
		const line = term.buffer.active.getLine(row);
		if (!line) return 0;
		return Math.max(0, Math.min(line.length, term.cols) - 1);
	}

	function ensureRowVisible(term: Terminal, row: number) {
		const viewportY = term.buffer.active.viewportY;
		if (row < viewportY) {
			term.scrollToLine(row);
		} else if (row >= viewportY + term.rows) {
			term.scrollToLine(Math.max(0, row - term.rows + 1));
		}
	}

	function applyVisualSelection() {
		if (!visual || !instance) return;
		const term = instance.term;
		const maxRow = Math.max(0, term.buffer.active.length - 1);
		visual.anchor.row = clamp(visual.anchor.row, 0, maxRow);
		visual.cursor.row = clamp(visual.cursor.row, 0, maxRow);
		ui.visualMode = visual.mode;

		if (visual.mode === 'line') {
			const start = Math.min(visual.anchor.row, visual.cursor.row);
			const end = Math.max(visual.anchor.row, visual.cursor.row);
			term.selectLines(start, end);
		} else {
			const anchorCol = clamp(visual.anchor.col, 0, maxColAt(term, visual.anchor.row));
			const cursorCol = clamp(visual.cursor.col, 0, maxColAt(term, visual.cursor.row));
			const anchorFirst =
				visual.anchor.row < visual.cursor.row ||
				(visual.anchor.row === visual.cursor.row && anchorCol <= cursorCol);
			const startRow = anchorFirst ? visual.anchor.row : visual.cursor.row;
			const startCol = anchorFirst ? anchorCol : cursorCol;
			const endRow = anchorFirst ? visual.cursor.row : visual.anchor.row;
			const endCol = anchorFirst ? cursorCol : anchorCol;
			const length = (endRow - startRow) * term.cols + (endCol - startCol + 1);
			term.select(startCol, startRow, Math.max(1, length));
		}

		ensureRowVisible(term, visual.cursor.row);
	}

	function enterVisual(mode: VisualMode = 'line') {
		if (!instance) return;
		if (ui.searchOpen) closeSearch();
		const term = instance.term;
		const buffer = term.buffer.active;
		const maxRow = Math.max(0, buffer.length - 1);
		const row = clamp(buffer.baseY + buffer.cursorY, 0, maxRow);
		const col = mode === 'char' ? clamp(buffer.cursorX, 0, maxColAt(term, row)) : 0;
		visual = {
			mode,
			anchor: { row, col },
			cursor: { row, col }
		};
		ui.copied = false;
		applyVisualSelection();
		term.focus();
	}

	function exitVisual(clearSelection = true) {
		visual = null;
		ui.visualMode = null;
		if (clearSelection) instance?.term.clearSelection();
	}

	function copyVisual() {
		if (!instance || !visual) return;
		const text = instance.term.getSelection();
		visual = null;
		ui.visualMode = null;
		if (text) {
			navigator.clipboard.writeText(text).catch(console.error);
			ui.copied = true;
			if (copiedTimer) clearTimeout(copiedTimer);
			copiedTimer = setTimeout(() => {
				ui.copied = false;
				copiedTimer = undefined;
			}, 1400);
		}
	}

	function toggleVisual() {
		if (visual) exitVisual(true);
		else enterVisual('line');
	}

	function moveVisual(action: string) {
		if (!visual || !instance) return;
		const term = instance.term;
		const maxRow = Math.max(0, term.buffer.active.length - 1);
		const page = Math.max(1, term.rows - 1);
		const cursor = visual.cursor;

		switch (action) {
			case 'up':
				cursor.row = clamp(cursor.row - 1, 0, maxRow);
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
			case 'down':
				cursor.row = clamp(cursor.row + 1, 0, maxRow);
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
			case 'left':
				if (visual.mode === 'char') {
					if (cursor.col > 0) cursor.col--;
					else if (cursor.row > 0) {
						cursor.row--;
						cursor.col = maxColAt(term, cursor.row);
					}
				}
				break;
			case 'right':
				if (visual.mode === 'char') {
					if (cursor.col < maxColAt(term, cursor.row)) cursor.col++;
					else if (cursor.row < maxRow) {
						cursor.row++;
						cursor.col = 0;
					}
				}
				break;
			case 'home':
				cursor.col = 0;
				break;
			case 'end':
				cursor.col = maxColAt(term, cursor.row);
				break;
			case 'top':
				cursor.row = 0;
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
			case 'bottom':
				cursor.row = maxRow;
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
			case 'page-up':
				cursor.row = clamp(cursor.row - page, 0, maxRow);
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
			case 'page-down':
				cursor.row = clamp(cursor.row + page, 0, maxRow);
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
		}

		applyVisualSelection();
	}

	function handleVisualKey(event: KeyboardEvent): boolean {
		if (!visual || !instance) return false;
		const key = event.key;
		const lower = key.toLowerCase();

		if ((event.ctrlKey || event.metaKey) && event.shiftKey && lower === 'c') {
			event.preventDefault();
			copyVisual();
			return true;
		}
		if (key === 'Escape' || key === 'q') {
			event.preventDefault();
			exitVisual(true);
			return true;
		}
		if (key === 'y' || key === 'Enter') {
			event.preventDefault();
			copyVisual();
			return true;
		}
		if (key === 'v') {
			event.preventDefault();
			visual.mode = 'char';
			applyVisualSelection();
			return true;
		}
		if (key === 'V') {
			event.preventDefault();
			visual.mode = 'line';
			applyVisualSelection();
			return true;
		}
		if (key === 'ArrowUp' || key === 'k') {
			event.preventDefault();
			moveVisual('up');
			return true;
		}
		if (key === 'ArrowDown' || key === 'j') {
			event.preventDefault();
			moveVisual('down');
			return true;
		}
		if (key === 'ArrowLeft' || key === 'h') {
			event.preventDefault();
			moveVisual('left');
			return true;
		}
		if (key === 'ArrowRight' || key === 'l') {
			event.preventDefault();
			moveVisual('right');
			return true;
		}
		if (key === 'PageUp' || (event.ctrlKey && lower === 'u')) {
			event.preventDefault();
			moveVisual('page-up');
			return true;
		}
		if (key === 'PageDown' || (event.ctrlKey && lower === 'd')) {
			event.preventDefault();
			moveVisual('page-down');
			return true;
		}
		if (key === 'Home' || key === '0') {
			event.preventDefault();
			moveVisual('home');
			return true;
		}
		if (key === 'End' || key === '$') {
			event.preventDefault();
			moveVisual('end');
			return true;
		}
		if (key === 'g') {
			event.preventDefault();
			moveVisual('top');
			return true;
		}
		if (key === 'G') {
			event.preventDefault();
			moveVisual('bottom');
			return true;
		}

		// Visual mode owns the keyboard; unhandled keys must not reach the shell.
		event.preventDefault();
		return true;
	}

	$effect(() => {
		const style = settingsStore.terminalStyle();
		if (!instance) return;
		if (instance.applyStyle(style) && ptyId !== null) {
			resizePty(ptyId, instance.term.cols, instance.term.rows).catch(console.error);
		}
	});

	$effect(() => {
		if (isActive?.() && instance) instance.term.focus();
	});

	onMount(() => {
		const el = container();
		if (!el) return;

		const terminal = createTerminal(el, settingsStore.terminalStyle());
		instance = terminal;
		const { term, fitAddon, searchAddon } = terminal;
		searchResultsDisposable = searchAddon.onDidChangeResults(({ resultIndex, resultCount }) => {
			ui.searchResultIndex = resultIndex;
			ui.searchResultCount = resultCount;
		});
		term.attachCustomKeyEventHandler(createKeyHandler(term, { onVisualKey: handleVisualKey }));
		if (isActive?.()) term.focus();

		const focusActive = () => {
			if (!disposed && isActive?.()) term.focus();
		};
		const handleWindowFocus = () => {
			const active = document.activeElement;
			if (!active || active === document.body || active === term.textarea) focusActive();
		};
		window.addEventListener('gibterm:window-shown', focusActive);
		window.addEventListener('focus', handleWindowFocus);

		const encoder = new TextEncoder();
		const decoder = new TextDecoder();

		openPty({
			cols: term.cols,
			rows: term.rows,
			cwd: cwd ?? null,
			command: command ?? null,
			onData: (buf) => {
				if (disposed) return;
				const bytes = new Uint8Array(buf);
				if (hasOsc7(bytes)) {
					const cwd = parseOsc7Cwd(decoder.decode(bytes));
					if (cwd) onCwdChange?.(cwd);
				}
				term.write(bytes);
			},
			onExit: (code) => {
				if (disposed) return;
				term.write('\r\n[Process exited]\r\n');
				onExit?.(code);
			}
		})
			.then((session) => {
				if (disposed) {
					closePty(session.id);
					return;
				}
				ptyId = session.id;
			})
			.catch((err) => {
				console.error(err);
				if (!disposed) {
					term.write(`\r\n[Failed to start: ${err}]\r\n`);
				}
			});

		const inputDisposable = term.onData((data) => {
			if (!disposed && ptyId !== null) {
				writeToPty(ptyId, encoder.encode(data)).catch(console.error);
			}
		});

		let resizeFrame = 0;
		const resizeObserver = new ResizeObserver(() => {
			if (disposed || resizeFrame) return;
			resizeFrame = requestAnimationFrame(() => {
				resizeFrame = 0;
				if (disposed) return;
				const { width, height } = el.getBoundingClientRect();
				if (width === 0 || height === 0) return;
				const prevCols = term.cols;
				const prevRows = term.rows;
				fitAddon.fit();
				if (ptyId !== null && (term.cols !== prevCols || term.rows !== prevRows)) {
					resizePty(ptyId, term.cols, term.rows).catch(console.error);
				}
			});
		});
		resizeObserver.observe(el);

		return () => {
			disposed = true;
			instance = null;
			visual = null;
			if (copiedTimer) clearTimeout(copiedTimer);
			searchResultsDisposable?.dispose();
			searchResultsDisposable = undefined;
			window.removeEventListener('gibterm:window-shown', focusActive);
			window.removeEventListener('focus', handleWindowFocus);
			inputDisposable.dispose();
			resizeObserver.disconnect();
			if (resizeFrame) cancelAnimationFrame(resizeFrame);
			if (ptyId !== null) closePty(ptyId);
			term.dispose();
		};
	});

	return {
		ui,
		focus,
		openSearch,
		closeSearch,
		setSearchQuery,
		toggleSearchCase,
		toggleSearchRegex,
		findNext,
		findPrevious,
		toggleVisual,
		enterVisual,
		exitVisual,
		copyVisual
	};
}
