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

type CharKind = 'space' | 'word' | 'punct';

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

function maxRowAt(term: Terminal): number {
	return Math.max(0, term.buffer.active.length - 1);
}

function maxColAt(term: Terminal, row: number): number {
	const line = term.buffer.active.getLine(row);
	if (!line) return 0;
	return Math.max(0, Math.min(line.length, term.cols) - 1);
}

function cellChars(term: Terminal, row: number, col: number): string {
	return term.buffer.active.getLine(row)?.getCell(col)?.getChars() ?? '';
}

function charKind(term: Terminal, pos: VisualCursor, bigWord: boolean): CharKind {
	const ch = cellChars(term, pos.row, pos.col);
	if (ch === '' || ch.trim() === '') return 'space';
	if (bigWord) return 'word';
	return /[\p{L}\p{N}_]/u.test(ch) ? 'word' : 'punct';
}

function nextPosition(term: Terminal, pos: VisualCursor): VisualCursor | null {
	const maxRow = maxRowAt(term);
	let row = pos.row;
	let col = pos.col + 1;
	while (row <= maxRow) {
		if (col <= maxColAt(term, row)) {
			if (cellChars(term, row, col) !== '') return { row, col };
			col++;
			continue;
		}
		row++;
		col = 0;
	}
	return null;
}

function prevPosition(term: Terminal, pos: VisualCursor): VisualCursor | null {
	let row = pos.row;
	let col = pos.col - 1;
	while (row >= 0) {
		if (col >= 0) {
			col = Math.min(col, maxColAt(term, row));
			if (cellChars(term, row, col) !== '') return { row, col };
			col--;
			continue;
		}
		row--;
		if (row >= 0) col = maxColAt(term, row);
	}
	return null;
}

function wordForward(term: Terminal, from: VisualCursor, bigWord: boolean): VisualCursor | null {
	let pos = from;
	const kind = charKind(term, pos, bigWord);
	if (kind !== 'space') {
		let cur = pos;
		while (true) {
			const next = nextPosition(term, cur);
			if (!next) return cur;
			if (next.row !== cur.row || charKind(term, next, bigWord) !== kind) {
				pos = next;
				break;
			}
			cur = next;
		}
	}
	while (charKind(term, pos, bigWord) === 'space') {
		const next = nextPosition(term, pos);
		if (!next) return pos;
		pos = next;
	}
	return pos;
}

function wordBackward(term: Terminal, from: VisualCursor, bigWord: boolean): VisualCursor | null {
	let pos = prevPosition(term, from);
	while (pos && charKind(term, pos, bigWord) === 'space') {
		pos = prevPosition(term, pos);
	}
	if (!pos) return null;
	const kind = charKind(term, pos, bigWord);
	let start = pos;
	while (true) {
		const prev = prevPosition(term, start);
		if (!prev || prev.row !== start.row || charKind(term, prev, bigWord) !== kind) break;
		start = prev;
	}
	return start;
}

function wordEnd(term: Terminal, from: VisualCursor, bigWord: boolean): VisualCursor | null {
	let pos = from;
	if (charKind(term, pos, bigWord) === 'space') {
		let next = nextPosition(term, pos);
		while (next && charKind(term, next, bigWord) === 'space') {
			next = nextPosition(term, next);
		}
		if (!next) return null;
		pos = next;
	} else {
		const next = nextPosition(term, pos);
		if (
			!next ||
			next.row !== pos.row ||
			charKind(term, next, bigWord) !== charKind(term, pos, bigWord)
		) {
			let candidate = next;
			while (candidate && charKind(term, candidate, bigWord) === 'space') {
				candidate = nextPosition(term, candidate);
			}
			if (!candidate) return pos;
			pos = candidate;
		}
	}
	const kind = charKind(term, pos, bigWord);
	let end = pos;
	while (true) {
		const next = nextPosition(term, end);
		if (!next || next.row !== end.row || charKind(term, next, bigWord) !== kind) break;
		end = next;
	}
	return end;
}

function firstNonBlank(term: Terminal, row: number): number {
	const maxCol = maxColAt(term, row);
	for (let col = 0; col <= maxCol; col++) {
		if (cellChars(term, row, col) !== '' && cellChars(term, row, col).trim() !== '') return col;
	}
	return 0;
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

	function resetUi() {
		ui.visualMode = null;
		ui.visualRow = 0;
		ui.visualCol = 0;
		ui.visualLines = 0;
	}

	function applySelection() {
		const instance = getInstance();
		if (!visual || !instance) return;
		const term = instance.term;
		const maxRow = maxRowAt(term);
		visual.anchor.row = clamp(visual.anchor.row, 0, maxRow);
		visual.cursor.row = clamp(visual.cursor.row, 0, maxRow);
		ui.visualMode = visual.mode;
		ui.visualRow = visual.cursor.row;
		ui.visualCol = visual.cursor.col;
		ui.visualLines = Math.abs(visual.cursor.row - visual.anchor.row) + 1;

		if (visual.mode === 'line') {
			const start = Math.min(visual.anchor.row, visual.cursor.row);
			const end = Math.max(visual.anchor.row, visual.cursor.row);
			term.selectLines(start, end);
		} else {
			const anchorCol = clamp(visual.anchor.col, 0, maxColAt(term, visual.anchor.row));
			const cursorCol = clamp(visual.cursor.col, 0, maxColAt(term, visual.cursor.row));
			visual.anchor.col = anchorCol;
			visual.cursor.col = cursorCol;
			ui.visualCol = cursorCol;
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

	function enter(mode: VisualMode = 'char') {
		const instance = getInstance();
		if (!instance) return;
		if (ui.searchOpen) closeSearch();
		const term = instance.term;
		const buffer = term.buffer.active;
		const maxRow = maxRowAt(term);
		const row = clamp(buffer.baseY + buffer.cursorY, 0, maxRow);
		const col = clamp(buffer.cursorX, 0, maxColAt(term, row));
		visual = {
			mode,
			anchor: { row, col: mode === 'char' ? col : 0 },
			cursor: { row, col: mode === 'char' ? col : 0 }
		};
		ui.copied = false;
		applySelection();
		term.focus();
	}

	function exit(clearSelection = true) {
		visual = null;
		resetUi();
		if (clearSelection) getInstance()?.term.clearSelection();
	}

	function copy() {
		const instance = getInstance();
		if (!instance || !visual) return;
		const text = instance.term.getSelection();
		visual = null;
		resetUi();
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
		else enter('char');
	}

	function move(action: string) {
		const instance = getInstance();
		if (!visual || !instance) return;
		const term = instance.term;
		const maxRow = maxRowAt(term);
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
			case 'first-non-blank':
				cursor.col = firstNonBlank(term, cursor.row);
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
			case 'viewport-top':
				cursor.row = clamp(term.buffer.active.viewportY, 0, maxRow);
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
			case 'viewport-middle':
				cursor.row = clamp(term.buffer.active.viewportY + Math.floor(term.rows / 2), 0, maxRow);
				cursor.col = clamp(cursor.col, 0, maxColAt(term, cursor.row));
				break;
			case 'viewport-bottom':
				cursor.row = clamp(term.buffer.active.viewportY + term.rows - 1, 0, maxRow);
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
			case 'next-word':
			case 'next-big-word': {
				const next = wordForward(term, cursor, action === 'next-big-word');
				if (next) {
					cursor.row = next.row;
					cursor.col = next.col;
				}
				break;
			}
			case 'previous-word':
			case 'previous-big-word': {
				const prev = wordBackward(term, cursor, action === 'previous-big-word');
				if (prev) {
					cursor.row = prev.row;
					cursor.col = prev.col;
				}
				break;
			}
			case 'word-end':
			case 'big-word-end': {
				const end = wordEnd(term, cursor, action === 'big-word-end');
				if (end) {
					cursor.row = end.row;
					cursor.col = end.col;
				}
				break;
			}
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
		if (key === 'o') {
			event.preventDefault();
			const anchor = visual.anchor;
			visual.anchor = visual.cursor;
			visual.cursor = anchor;
			applySelection();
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
		if (key === 'w') {
			event.preventDefault();
			move('next-word');
			return true;
		}
		if (key === 'W') {
			event.preventDefault();
			move('next-big-word');
			return true;
		}
		if (key === 'b') {
			event.preventDefault();
			move('previous-word');
			return true;
		}
		if (key === 'B') {
			event.preventDefault();
			move('previous-big-word');
			return true;
		}
		if (key === 'e') {
			event.preventDefault();
			move('word-end');
			return true;
		}
		if (key === 'E') {
			event.preventDefault();
			move('big-word-end');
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
		if (key === '^') {
			event.preventDefault();
			move('first-non-blank');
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
		if (key === 'H') {
			event.preventDefault();
			move('viewport-top');
			return true;
		}
		if (key === 'M') {
			event.preventDefault();
			move('viewport-middle');
			return true;
		}
		if (key === 'L') {
			event.preventDefault();
			move('viewport-bottom');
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
