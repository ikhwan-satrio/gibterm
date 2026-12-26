import type { ITheme } from '@xterm/xterm';

export interface ThemeUi {
	bg: string;
	panel: string;
	elevated: string;
	sidebar: string;
	border: string;
	borderStrong: string;
	fg: string;
	muted: string;
	subtle: string;
	accent: string;
	accentFg: string;
	danger: string;
}

export interface ThemePalette {
	id: string;
	name: string;
	description: string;
	ui: ThemeUi;
	terminal: ITheme;
}

export const themes: ThemePalette[] = [
	{
		id: 'midnight',
		name: 'Midnight',
		description: 'GitHub-inspired cool dark',
		ui: {
			bg: '#0d1117',
			panel: '#131920',
			elevated: '#1c232d',
			sidebar: '#0a0e14',
			border: '#232b36',
			borderStrong: '#37414f',
			fg: '#e6edf3',
			muted: '#8b949e',
			subtle: '#6e7681',
			accent: '#58a6ff',
			accentFg: '#05121f',
			danger: '#f85149'
		},
		terminal: {
			background: '#0d1117',
			foreground: '#e6edf3',
			cursor: '#58a6ff',
			cursorAccent: '#0d1117',
			selectionBackground: '#264f78',
			black: '#484f58',
			red: '#ff7b72',
			green: '#3fb950',
			yellow: '#d29922',
			blue: '#58a6ff',
			magenta: '#bc8cff',
			cyan: '#39c5cf',
			white: '#b1bac4',
			brightBlack: '#6e7681',
			brightRed: '#ffa198',
			brightGreen: '#56d364',
			brightYellow: '#e3b341',
			brightBlue: '#79c0ff',
			brightMagenta: '#d2a8ff',
			brightCyan: '#56d4dd',
			brightWhite: '#f0f6fc'
		}
	},
	{
		id: 'nord',
		name: 'Nord',
		description: 'Arctic, calm blue-grey',
		ui: {
			bg: '#2e3440',
			panel: '#343b49',
			elevated: '#3b4252',
			sidebar: '#272c36',
			border: '#3f4758',
			borderStrong: '#4c566a',
			fg: '#eceff4',
			muted: '#a3abbc',
			subtle: '#7b8496',
			accent: '#88c0d0',
			accentFg: '#1d242e',
			danger: '#bf616a'
		},
		terminal: {
			background: '#2e3440',
			foreground: '#d8dee9',
			cursor: '#88c0d0',
			cursorAccent: '#2e3440',
			selectionBackground: '#4c566a',
			black: '#3b4252',
			red: '#bf616a',
			green: '#a3be8c',
			yellow: '#ebcb8b',
			blue: '#81a1c1',
			magenta: '#b48ead',
			cyan: '#88c0d0',
			white: '#e5e9f0',
			brightBlack: '#4c566a',
			brightRed: '#bf616a',
			brightGreen: '#a3be8c',
			brightYellow: '#ebcb8b',
			brightBlue: '#81a1c1',
			brightMagenta: '#b48ead',
			brightCyan: '#8fbcbb',
			brightWhite: '#eceff4'
		}
	},
	{
		id: 'dracula',
		name: 'Dracula',
		description: 'Vivid purple on charcoal',
		ui: {
			bg: '#282a36',
			panel: '#2d303e',
			elevated: '#343746',
			sidebar: '#21222c',
			border: '#3d4153',
			borderStrong: '#555a70',
			fg: '#f8f8f2',
			muted: '#a6acc4',
			subtle: '#7f85a0',
			accent: '#bd93f9',
			accentFg: '#171820',
			danger: '#ff5555'
		},
		terminal: {
			background: '#282a36',
			foreground: '#f8f8f2',
			cursor: '#ff79c6',
			cursorAccent: '#282a36',
			selectionBackground: '#44475a',
			black: '#21222c',
			red: '#ff5555',
			green: '#50fa7b',
			yellow: '#f1fa8c',
			blue: '#bd93f9',
			magenta: '#ff79c6',
			cyan: '#8be9fd',
			white: '#f8f8f2',
			brightBlack: '#6272a4',
			brightRed: '#ff6e6e',
			brightGreen: '#69ff94',
			brightYellow: '#ffffa5',
			brightBlue: '#d6acff',
			brightMagenta: '#ff92df',
			brightCyan: '#a4ffff',
			brightWhite: '#ffffff'
		}
	},
	{
		id: 'gruvbox',
		name: 'Gruvbox',
		description: 'Warm retro earth tones',
		ui: {
			bg: '#1d2021',
			panel: '#242726',
			elevated: '#2b2e2c',
			sidebar: '#17191a',
			border: '#353836',
			borderStrong: '#504945',
			fg: '#ebdbb2',
			muted: '#a89984',
			subtle: '#7c6f64',
			accent: '#fabd2f',
			accentFg: '#1d2021',
			danger: '#fb4934'
		},
		terminal: {
			background: '#1d2021',
			foreground: '#ebdbb2',
			cursor: '#fabd2f',
			cursorAccent: '#1d2021',
			selectionBackground: '#504945',
			black: '#282828',
			red: '#cc241d',
			green: '#98971a',
			yellow: '#d79921',
			blue: '#458588',
			magenta: '#b16286',
			cyan: '#689d6a',
			white: '#a89984',
			brightBlack: '#928374',
			brightRed: '#fb4934',
			brightGreen: '#b8bb26',
			brightYellow: '#fabd2f',
			brightBlue: '#83a598',
			brightMagenta: '#d3869b',
			brightCyan: '#8ec07c',
			brightWhite: '#ebdbb2'
		}
	},
	{
		id: 'catppuccin',
		name: 'Catppuccin Mocha',
		description: 'Soft pastel on deep indigo',
		ui: {
			bg: '#1e1e2e',
			panel: '#252537',
			elevated: '#2f2f44',
			sidebar: '#181825',
			border: '#36364f',
			borderStrong: '#4b4b6b',
			fg: '#cdd6f4',
			muted: '#a0a4bd',
			subtle: '#7f83a0',
			accent: '#cba6f7',
			accentFg: '#16161e',
			danger: '#f38ba8'
		},
		terminal: {
			background: '#1e1e2e',
			foreground: '#cdd6f4',
			cursor: '#f5e0dc',
			cursorAccent: '#1e1e2e',
			selectionBackground: '#414559',
			black: '#45475a',
			red: '#f38ba8',
			green: '#a6e3a1',
			yellow: '#f9e2af',
			blue: '#89b4fa',
			magenta: '#f5c2e7',
			cyan: '#94e2d5',
			white: '#bac2de',
			brightBlack: '#585b70',
			brightRed: '#f38ba8',
			brightGreen: '#a6e3a1',
			brightYellow: '#f9e2af',
			brightBlue: '#89b4fa',
			brightMagenta: '#f5c2e7',
			brightCyan: '#94e2d5',
			brightWhite: '#a6adc8'
		}
	},
	{
		id: 'tokyo-night',
		name: 'Tokyo Night',
		description: 'Neon blue on midnight city',
		ui: {
			bg: '#1a1b26',
			panel: '#1f2030',
			elevated: '#292b40',
			sidebar: '#15161f',
			border: '#2e3148',
			borderStrong: '#434a6d',
			fg: '#c0caf5',
			muted: '#8b93b8',
			subtle: '#69709a',
			accent: '#7aa2f7',
			accentFg: '#12131c',
			danger: '#f7768e'
		},
		terminal: {
			background: '#1a1b26',
			foreground: '#c0caf5',
			cursor: '#c0caf5',
			cursorAccent: '#1a1b26',
			selectionBackground: '#33467c',
			black: '#414868',
			red: '#f7768e',
			green: '#9ece6a',
			yellow: '#e0af68',
			blue: '#7aa2f7',
			magenta: '#bb9af7',
			cyan: '#7dcfff',
			white: '#a9b1d6',
			brightBlack: '#565f89',
			brightRed: '#f7768e',
			brightGreen: '#9ece6a',
			brightYellow: '#e0af68',
			brightBlue: '#7aa2f7',
			brightMagenta: '#bb9af7',
			brightCyan: '#7dcfff',
			brightWhite: '#c0caf5'
		}
	}
];

export const DEFAULT_THEME_ID = 'midnight';

export function getTheme(id: string): ThemePalette {
	return themes.find((theme) => theme.id === id) ?? themes[0];
}

export function withAlpha(hex: string, alpha: number): string {
	const value = hex.replace('#', '');
	const r = parseInt(value.slice(0, 2), 16);
	const g = parseInt(value.slice(2, 4), 16);
	const b = parseInt(value.slice(4, 6), 16);
	const a = Math.min(1, Math.max(0, alpha));
	return `rgba(${r}, ${g}, ${b}, ${a})`;
}
