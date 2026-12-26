import { onMount } from 'svelte';
import { createTerminal, type TerminalInstance } from './xterm';
import { createKeyHandler } from './keyboard';
import { parseOsc7Cwd } from './osc7';
import { openPty, writeToPty, resizePty, closePty } from './pty';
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

export interface TerminalProps {
	onCwdChange?: (cwd: string) => void;
}

export function useTerminal(
	container: () => HTMLDivElement | undefined,
	{ onCwdChange }: TerminalProps = {}
) {
	let instance: TerminalInstance | null = null;
	let ptyId: number | null = null;
	let disposed = false;

	$effect(() => {
		const style = settingsStore.terminalStyle();
		if (!instance) return;
		if (instance.applyStyle(style) && ptyId !== null) {
			resizePty(ptyId, instance.term.cols, instance.term.rows).catch(console.error);
		}
	});

	onMount(() => {
		const el = container();
		if (!el) return;

		const terminal = createTerminal(el, settingsStore.terminalStyle());
		instance = terminal;
		const { term, fitAddon } = terminal;
		term.attachCustomKeyEventHandler(createKeyHandler(term));

		const encoder = new TextEncoder();
		const decoder = new TextDecoder();

		openPty({
			cols: term.cols,
			rows: term.rows,
			onData: (buf) => {
				if (disposed) return;
				const bytes = new Uint8Array(buf);
				if (hasOsc7(bytes)) {
					const cwd = parseOsc7Cwd(decoder.decode(bytes));
					if (cwd) onCwdChange?.(cwd);
				}
				term.write(bytes);
			},
			onExit: () => {
				if (!disposed) term.write('\r\n[Process exited]\r\n');
			}
		})
			.then((session) => {
				if (disposed) {
					closePty(session.id);
					return;
				}
				ptyId = session.id;
			})
			.catch(console.error);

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
			inputDisposable.dispose();
			resizeObserver.disconnect();
			if (resizeFrame) cancelAnimationFrame(resizeFrame);
			if (ptyId !== null) closePty(ptyId);
			term.dispose();
		};
	});
}
