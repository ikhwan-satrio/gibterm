import type { Terminal } from '@xterm/xterm';
import type { TerminalInstance } from '../xterm';
import type { TerminalUiState, VisualMode } from './types';

interface VisualCursor {
	row: number;
	col: number;
}

interface VisualState {
	mode: VisualMode;
	anchor: VisualCursor;
	cursor: VisualCursor;
}

export interface TerminalVisualController {
	readonly active: boolean;
	toggle(): void;
	enter(mode?: VisualMode): void;
	exit(clearSelection?: boolean): void;
	copy(): void;
	handleKey(event: KeyboardEvent): boolean;
	dispose(): void;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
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

export function createTerminalVisual(
	getInstance: () => TerminalInstance | null,
	ui: TerminalUiState,
	closeSearch: () => void
): TerminalVisualController {
	let visual: VisualState | null = null;
	let copiedTimer: ReturnType<typeof setTimeout> | undefined;

	function applySelection() {
		const instance = getInstance();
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

	function enter(mode: VisualMode = 'line') {
		const instance = getInstance();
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
		applySelection();
		term.focus();
	}

	function exit(clearSelection = true) {
		visual = null;
		ui.visualMode = null;
		if (clearSelection) getInstance()?.term.clearSelection();
	}

	function copy() {
		const instance = getInstance();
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

	function toggle() {
		if (visual) exit(true);
		else enter('line');
	}

	function move(action: string) {
		const instance = getInstance();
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

		applySelection();
	}

	function handleKey(event: KeyboardEvent): boolean {
		if (!visual || !getInstance()) return false;
		const key = event.key;
		const lower = key.toLowerCase();

		if ((event.ctrlKey || event.metaKey) && event.shiftKey && lower === 'c') {
			event.preventDefault();
			copy();
			return true;
		}
		if (key === 'Escape' || key === 'q') {
			event.preventDefault();
			exit(true);
			return true;
		}
		if (key === 'y' || key === 'Enter') {
			event.preventDefault();
			copy();
			return true;
		}
		if (key === 'v') {
			event.preventDefault();
			visual.mode = 'char';
			applySelection();
			return true;
		}
		if (key === 'V') {
			event.preventDefault();
			visual.mode = 'line';
			applySelection();
			return true;
		}
		if (key === 'ArrowUp' || key === 'k') {
			event.preventDefault();
			move('up');
			return true;
		}
		if (key === 'ArrowDown' || key === 'j') {
			event.preventDefault();
			move('down');
			return true;
		}
		if (key === 'ArrowLeft' || key === 'h') {
			event.preventDefault();
			move('left');
			return true;
		}
		if (key === 'ArrowRight' || key === 'l') {
			event.preventDefault();
			move('right');
			return true;
		}
		if (key === 'PageUp' || (event.ctrlKey && lower === 'u')) {
			event.preventDefault();
			move('page-up');
			return true;
		}
		if (key === 'PageDown' || (event.ctrlKey && lower === 'd')) {
			event.preventDefault();
			move('page-down');
			return true;
		}
		if (key === 'Home' || key === '0') {
			event.preventDefault();
			move('home');
			return true;
		}
		if (key === 'End' || key === '$') {
			event.preventDefault();
			move('end');
			return true;
		}
		if (key === 'g') {
			event.preventDefault();
			move('top');
			return true;
		}
		if (key === 'G') {
			event.preventDefault();
			move('bottom');
			return true;
		}

		// Visual mode owns the keyboard; unhandled keys must not reach the shell.
		event.preventDefault();
		return true;
	}

	return {
		get active() {
			return visual !== null;
		},
		toggle,
		enter,
		exit,
		copy,
		handleKey,
		dispose() {
			if (copiedTimer) {
				clearTimeout(copiedTimer);
				copiedTimer = undefined;
			}
		}
	};
}
