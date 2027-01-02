import { Terminal, type ITheme } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebglAddon } from '@xterm/addon-webgl';
import { ImageAddon } from '@xterm/addon-image';
import { SearchAddon } from '@xterm/addon-search';
import '@xterm/xterm/css/xterm.css';
import { getTheme } from '$lib/themes';

export interface TerminalStyle {
	themeId: string;
	fontSize: number;
	fontFamily: string;
	lineHeight: number;
	scrollback: number;
	cursorBlink: boolean;
	opacity: number;
}

export interface TerminalInstance {
	term: Terminal;
	fitAddon: FitAddon;
	searchAddon: SearchAddon;
	applyStyle: (style: TerminalStyle) => boolean;
	setWebglActive: (active: boolean) => void;
}

export const DEFAULT_TERMINAL_STYLE: TerminalStyle = {
	themeId: 'midnight',
	fontSize: 14,
	fontFamily:
		"'JetBrains Mono Variable', 'JetBrainsMono Nerd Font', 'Symbols Nerd Font', monospace",
	lineHeight: 1.2,
	scrollback: 5000,
	cursorBlink: true,
	opacity: 0.9
};

function buildTheme(style: TerminalStyle): ITheme {
	const palette = getTheme(style.themeId);
	return {
		...palette.terminal,
		background: 'rgba(0, 0, 0, 0)',
		cursorAccent: palette.terminal.background
	};
}

function applyOptions(term: Terminal, previous: TerminalStyle, next: TerminalStyle): boolean {
	if (previous.themeId !== next.themeId) {
		term.options.theme = buildTheme(next);
	}
	if (previous.cursorBlink !== next.cursorBlink) term.options.cursorBlink = next.cursorBlink;
	if (previous.scrollback !== next.scrollback) term.options.scrollback = next.scrollback;

	let layoutChanged = false;
	if (previous.fontSize !== next.fontSize) {
		term.options.fontSize = next.fontSize;
		layoutChanged = true;
	}
	if (previous.fontFamily !== next.fontFamily) {
		term.options.fontFamily = next.fontFamily;
		layoutChanged = true;
	}
	if (previous.lineHeight !== next.lineHeight) {
		term.options.lineHeight = next.lineHeight;
		layoutChanged = true;
	}
	return layoutChanged;
}

export function createTerminal(
	container: HTMLElement,
	style: TerminalStyle = DEFAULT_TERMINAL_STYLE,
	webglActive = true
): TerminalInstance {
	const term = new Terminal({
		allowProposedApi: true,
		allowTransparency: true,
		cursorBlink: style.cursorBlink,
		fontSize: style.fontSize,
		fontFamily: style.fontFamily,
		lineHeight: style.lineHeight,
		scrollback: style.scrollback,
		theme: buildTheme(style)
	});

	const fitAddon = new FitAddon();
	term.loadAddon(fitAddon);
	const searchAddon = new SearchAddon({ highlightLimit: 1000 });
	term.loadAddon(searchAddon);
	term.open(container);
	fitAddon.fit();

	loadImageAddon(term);

	let currentStyle = style;
	let webglRequested = false;
	let webglAddon: WebglAddon | null = null;

	function setWebglActive(active: boolean) {
		if (active === webglRequested) return;
		webglRequested = active;

		if (!active) {
			const addon = webglAddon;
			webglAddon = null;
			try {
				addon?.dispose();
			} catch {
				webglAddon = null;
			}
			return;
		}

		try {
			const addon = new WebglAddon();
			addon.onContextLoss(() => {
				if (webglAddon === addon) webglAddon = null;
				addon.dispose();
			});
			term.loadAddon(addon);
			webglAddon = addon;
		} catch {
			webglAddon = null;
		}
	}

	setWebglActive(webglActive);

	return {
		term,
		fitAddon,
		searchAddon,
		applyStyle(next: TerminalStyle) {
			if (next === currentStyle) return false;
			const layoutChanged = applyOptions(term, currentStyle, next);
			currentStyle = next;
			if (layoutChanged) fitAddon.fit();
			return layoutChanged;
		},
		setWebglActive
	};
}

function loadImageAddon(term: Terminal): void {
	try {
		const imageAddon = new ImageAddon({
			sixelSupport: true,
			iipSupport: true,
			enableSizeReports: true,
			pixelLimit: 4_194_304,
			storageLimit: 16,
			sixelSizeLimit: 4_000_000,
			iipSizeLimit: 4_000_000,
			showPlaceholder: true
		});
		term.loadAddon(imageAddon);
	} catch (e) {
		console.warn('Image addon failed to load:', e);
	}
}
