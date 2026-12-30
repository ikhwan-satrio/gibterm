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
	},
	{
		id: 'one-dark',
		name: 'One Dark',
		description: 'Balanced atom-inspired charcoal',
		ui: {
			bg: '#282c34',
			panel: '#2f343f',
			elevated: '#3a404d',
			sidebar: '#21252b',
			border: '#3b4048',
			borderStrong: '#4b5263',
			fg: '#abb2bf',
			muted: '#8b92a0',
			subtle: '#696e7a',
			accent: '#61afef',
			accentFg: '#10151c',
			danger: '#e06c75'
		},
		terminal: {
			background: '#282c34',
			foreground: '#abb2bf',
			cursor: '#528bff',
			cursorAccent: '#282c34',
			selectionBackground: '#3e4451',
			black: '#1e2127',
			red: '#e06c75',
			green: '#98c379',
			yellow: '#e5c07b',
			blue: '#61afef',
			magenta: '#c678dd',
			cyan: '#56b6c2',
			white: '#abb2bf',
			brightBlack: '#5c6370',
			brightRed: '#e06c75',
			brightGreen: '#98c379',
			brightYellow: '#e5c07b',
			brightBlue: '#61afef',
			brightMagenta: '#c678dd',
			brightCyan: '#56b6c2',
			brightWhite: '#ffffff'
		}
	},
	{
		id: 'rose-pine',
		name: 'Rosé Pine',
		description: 'Soft rose and lavender dusk',
		ui: {
			bg: '#191724',
			panel: '#1f1d2e',
			elevated: '#26233a',
			sidebar: '#16141f',
			border: '#2a273f',
			borderStrong: '#403d52',
			fg: '#e0def4',
			muted: '#908caa',
			subtle: '#6e6a86',
			accent: '#c4a7e7',
			accentFg: '#14121d',
			danger: '#eb6f92'
		},
		terminal: {
			background: '#191724',
			foreground: '#e0def4',
			cursor: '#524f67',
			cursorAccent: '#191724',
			selectionBackground: '#403d52',
			black: '#26233a',
			red: '#eb6f92',
			green: '#31748f',
			yellow: '#f6c177',
			blue: '#9ccfd8',
			magenta: '#c4a7e7',
			cyan: '#ebbcba',
			white: '#e0def4',
			brightBlack: '#6e6a86',
			brightRed: '#eb6f92',
			brightGreen: '#31748f',
			brightYellow: '#f6c177',
			brightBlue: '#9ccfd8',
			brightMagenta: '#c4a7e7',
			brightCyan: '#ebbcba',
			brightWhite: '#e0def4'
		}
	},
	{
		id: 'kanagawa',
		name: 'Kanagawa',
		description: 'Ink-washed ukiyo-e blues',
		ui: {
			bg: '#1f1f28',
			panel: '#252534',
			elevated: '#2d2d3d',
			sidebar: '#16161d',
			border: '#363646',
			borderStrong: '#54546d',
			fg: '#dcd7ba',
			muted: '#9f9d92',
			subtle: '#727169',
			accent: '#7e9cd8',
			accentFg: '#14151c',
			danger: '#e46876'
		},
		terminal: {
			background: '#1f1f28',
			foreground: '#dcd7ba',
			cursor: '#c8c093',
			cursorAccent: '#1f1f28',
			selectionBackground: '#2d4f67',
			black: '#16161d',
			red: '#c34043',
			green: '#76946a',
			yellow: '#c0a36e',
			blue: '#7e9cd8',
			magenta: '#957fb8',
			cyan: '#6a9589',
			white: '#c8c093',
			brightBlack: '#727169',
			brightRed: '#e82424',
			brightGreen: '#98bb6c',
			brightYellow: '#e6c384',
			brightBlue: '#7fb4ca',
			brightMagenta: '#938aa9',
			brightCyan: '#7aa89f',
			brightWhite: '#dcd7ba'
		}
	},
	{
		id: 'solarized-dark',
		name: 'Solarized Dark',
		description: 'Precision teal and balanced accents',
		ui: {
			bg: '#002b36',
			panel: '#073642',
			elevated: '#0e4b59',
			sidebar: '#00212b',
			border: '#144552',
			borderStrong: '#586e75',
			fg: '#93a1a1',
			muted: '#839496',
			subtle: '#657b83',
			accent: '#268bd2',
			accentFg: '#001f29',
			danger: '#dc322f'
		},
		terminal: {
			background: '#002b36',
			foreground: '#839496',
			cursor: '#93a1a1',
			cursorAccent: '#002b36',
			selectionBackground: '#073642',
			black: '#073642',
			red: '#dc322f',
			green: '#859900',
			yellow: '#b58900',
			blue: '#268bd2',
			magenta: '#d33682',
			cyan: '#2aa198',
			white: '#eee8d5',
			brightBlack: '#586e75',
			brightRed: '#cb4b16',
			brightGreen: '#586e75',
			brightYellow: '#657b83',
			brightBlue: '#839496',
			brightMagenta: '#6c71c4',
			brightCyan: '#93a1a1',
			brightWhite: '#fdf6e3'
		}
	},
	{
		id: 'everforest',
		name: 'Everforest',
		description: 'Muted forest greens and warm paper',
		ui: {
			bg: '#2d353b',
			panel: '#343f44',
			elevated: '#3d484d',
			sidebar: '#272e33',
			border: '#414b50',
			borderStrong: '#5c6a72',
			fg: '#d3c6aa',
			muted: '#9da9a0',
			subtle: '#7a8478',
			accent: '#a7c080',
			accentFg: '#1f271f',
			danger: '#e67e80'
		},
		terminal: {
			background: '#2d353b',
			foreground: '#d3c6aa',
			cursor: '#d3c6aa',
			cursorAccent: '#2d353b',
			selectionBackground: '#475258',
			black: '#475258',
			red: '#e67e80',
			green: '#a7c080',
			yellow: '#dbbc7f',
			blue: '#7fbbb3',
			magenta: '#d699b6',
			cyan: '#83c092',
			white: '#d3c6aa',
			brightBlack: '#7a8478',
			brightRed: '#e67e80',
			brightGreen: '#a7c080',
			brightYellow: '#dbbc7f',
			brightBlue: '#7fbbb3',
			brightMagenta: '#d699b6',
			brightCyan: '#83c092',
			brightWhite: '#f3ead3'
		}
	},
	{
		id: 'github-dimmed',
		name: 'GitHub Dimmed',
		description: 'Low-glare GitHub dark workspace',
		ui: {
			bg: '#22272e',
			panel: '#292e36',
			elevated: '#373e47',
			sidebar: '#1c2128',
			border: '#373e47',
			borderStrong: '#545d68',
			fg: '#adbac7',
			muted: '#8b949e',
			subtle: '#768390',
			accent: '#539bf5',
			accentFg: '#0b1622',
			danger: '#f47067'
		},
		terminal: {
			background: '#22272e',
			foreground: '#adbac7',
			cursor: '#539bf5',
			cursorAccent: '#22272e',
			selectionBackground: '#444c56',
			black: '#545d68',
			red: '#f47067',
			green: '#57ab5a',
			yellow: '#c69026',
			blue: '#539bf5',
			magenta: '#b083f0',
			cyan: '#39c5cf',
			white: '#909dab',
			brightBlack: '#636e7b',
			brightRed: '#ff938a',
			brightGreen: '#6bc46d',
			brightYellow: '#daaa3f',
			brightBlue: '#6cb6ff',
			brightMagenta: '#b083f0',
			brightCyan: '#39c5cf',
			brightWhite: '#cdd9e5'
		}
	},
	{
		id: 'ayu-mirage',
		name: 'Ayu Mirage',
		description: 'Deep slate with warm cyan highlights',
		ui: {
			bg: '#1f2430',
			panel: '#232834',
			elevated: '#2a303c',
			sidebar: '#1a1f29',
			border: '#2d3441',
			borderStrong: '#3d4658',
			fg: '#cccac2',
			muted: '#9aa0aa',
			subtle: '#707a8c',
			accent: '#73d0ff',
			accentFg: '#10161f',
			danger: '#f28779'
		},
		terminal: {
			background: '#1f2430',
			foreground: '#cccac2',
			cursor: '#ffcc66',
			cursorAccent: '#1f2430',
			selectionBackground: '#33415c',
			black: '#1f2430',
			red: '#f28779',
			green: '#bae67e',
			yellow: '#ffd580',
			blue: '#73d0ff',
			magenta: '#d4bfff',
			cyan: '#95e6cb',
			white: '#c7c7c7',
			brightBlack: '#707a8c',
			brightRed: '#ff7a72',
			brightGreen: '#d5ff80',
			brightYellow: '#ffd173',
			brightBlue: '#5ccfe6',
			brightMagenta: '#dabafa',
			brightCyan: '#95e6cb',
			brightWhite: '#ffffff'
		}
	},
	{
		id: 'synthwave-84',
		name: "Synthwave '84",
		description: 'Neon magenta and electric cyan',
		ui: {
			bg: '#241b2f',
			panel: '#2a2139',
			elevated: '#34294a',
			sidebar: '#1b1426',
			border: '#3b2d52',
			borderStrong: '#5a4878',
			fg: '#f0e9ff',
			muted: '#a99bc4',
			subtle: '#76688f',
			accent: '#ff7edb',
			accentFg: '#1c1226',
			danger: '#fe4450'
		},
		terminal: {
			background: '#241b2f',
			foreground: '#f0e9ff',
			cursor: '#ff7edb',
			cursorAccent: '#241b2f',
			selectionBackground: '#4b3d6b',
			black: '#2a2139',
			red: '#fe4450',
			green: '#72f1b8',
			yellow: '#fede5d',
			blue: '#36f9f6',
			magenta: '#ff7edb',
			cyan: '#36f9f6',
			white: '#f0e9ff',
			brightBlack: '#76688f',
			brightRed: '#fe4450',
			brightGreen: '#72f1b8',
			brightYellow: '#fede5d',
			brightBlue: '#36f9f6',
			brightMagenta: '#ff7edb',
			brightCyan: '#36f9f6',
			brightWhite: '#ffffff'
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
