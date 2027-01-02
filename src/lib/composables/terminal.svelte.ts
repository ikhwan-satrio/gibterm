import { onMount } from 'svelte';
import { createTerminal } from './xterm';
import { createKeyHandler } from './keyboard';
import { hasOsc7, parseOsc7Cwd } from './osc7';
import { openPty, writeToPty, resizePty, closePty } from './pty';
import { settingsStore } from '$lib/stores/settings.svelte';
import { createTerminalSearch } from './terminal/search';
import { createTerminalVisual } from './terminal/visual';
import type { TerminalController, TerminalProps, TerminalUiState } from './terminal/types';

export type {
	TerminalController,
	TerminalProps,
	TerminalUiState,
	VisualMode
} from './terminal/types';

export function useTerminal(
	container: () => HTMLDivElement | undefined,
	{ cwd, command, isActive, isVisible, onCwdChange, onExit }: TerminalProps = {}
): TerminalController {
	let instance: ReturnType<typeof createTerminal> | null = null;
	let ptyId: number | null = null;
	let disposed = false;
	let searchResultsDisposable: { dispose(): void } | undefined;
	let resizeTimer: ReturnType<typeof setTimeout> | undefined;
	let desiredPtySize: { cols: number; rows: number } | null = null;
	const encoder = new TextEncoder();

	const ui = $state<TerminalUiState>({
		searchOpen: false,
		searchQuery: '',
		searchCaseSensitive: false,
		searchRegex: false,
		searchResultIndex: -1,
		searchResultCount: 0,
		searchFocusToken: 0,
		visualMode: null,
		visualRow: 0,
		visualCol: 0,
		visualLines: 0,
		copied: false
	});

	const search = createTerminalSearch(
		() => instance,
		ui,
		() => isActive?.() ?? false
	);
	const visual = createTerminalVisual(
		() => instance,
		ui,
		() => search.close()
	);

	function focus() {
		if (!instance) return;
		if (isActive?.()) instance.term.focus();
	}

	function insertText(text: string) {
		if (disposed || ptyId === null || !text) return;
		writeToPty(ptyId, encoder.encode(text)).catch(console.error);
	}

	function openSearch() {
		if (!instance) return;
		if (visual.active) visual.exit(true);
		search.open();
	}

	function schedulePtyResize(cols: number, rows: number) {
		desiredPtySize = { cols, rows };
		if (resizeTimer) return;
		resizeTimer = setTimeout(() => {
			resizeTimer = undefined;
			flushPtyResize();
		}, 70);
	}

	function flushPtyResize() {
		if (disposed || ptyId === null || !desiredPtySize) return;
		const { cols, rows } = desiredPtySize;
		desiredPtySize = null;
		resizePty(ptyId, cols, rows).catch(console.error);
	}

	$effect(() => {
		const style = settingsStore.terminalStyle();
		if (!instance) return;
		if (instance.applyStyle(style)) {
			schedulePtyResize(instance.term.cols, instance.term.rows);
		}
	});

	$effect(() => {
		const visible = isVisible?.() !== false;
		instance?.setWebglActive(visible);
	});

	$effect(() => {
		if (!isActive?.() || !instance || isVisible?.() === false) return;
		const term = instance.term;
		instance.fitAddon.fit();
		schedulePtyResize(term.cols, term.rows);
		term.focus();
	});

	onMount(() => {
		const el = container();
		if (!el) return;

		const terminal = createTerminal(el, settingsStore.terminalStyle(), isVisible?.() !== false);
		instance = terminal;
		const { term } = terminal;
		searchResultsDisposable = terminal.searchAddon.onDidChangeResults(
			({ resultIndex, resultCount }) => {
				ui.searchResultIndex = resultIndex;
				ui.searchResultCount = resultCount;
			}
		);
		term.attachCustomKeyEventHandler(createKeyHandler(term, { onVisualKey: visual.handleKey }));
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
					const nextCwd = parseOsc7Cwd(decoder.decode(bytes));
					if (nextCwd) onCwdChange?.(nextCwd);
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
				flushPtyResize();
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
				if (disposed || isVisible?.() === false) return;
				const { width, height } = el.getBoundingClientRect();
				if (width === 0 || height === 0) return;
				const prevCols = term.cols;
				const prevRows = term.rows;
				terminal.fitAddon.fit();
				if (term.cols !== prevCols || term.rows !== prevRows) {
					schedulePtyResize(term.cols, term.rows);
				}
			});
		});
		resizeObserver.observe(el);

		return () => {
			disposed = true;
			instance = null;
			search.dispose();
			visual.dispose();
			searchResultsDisposable?.dispose();
			searchResultsDisposable = undefined;
			if (resizeTimer) clearTimeout(resizeTimer);
			resizeTimer = undefined;
			desiredPtySize = null;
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
		insertText,
		openSearch,
		closeSearch: () => search.close(),
		setSearchQuery: (query) => search.setQuery(query),
		toggleSearchCase: () => search.toggleCase(),
		toggleSearchRegex: () => search.toggleRegex(),
		findNext: () => search.findNext(),
		findPrevious: () => search.findPrevious(),
		toggleVisual: () => visual.toggle(),
		enterVisual: (mode) => visual.enter(mode),
		exitVisual: (clearSelection) => visual.exit(clearSelection),
		copyVisual: () => visual.copy()
	};
}
