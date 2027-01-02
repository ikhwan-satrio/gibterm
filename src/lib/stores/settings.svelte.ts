import { load, type Store } from '@tauri-apps/plugin-store';
import { DEFAULT_THEME_ID, getTheme, withAlpha } from '$lib/themes';
import { DEFAULT_TERMINAL_STYLE, type TerminalStyle } from '$lib/composables/xterm';
import type { FileIconStyle } from '$lib/file-icons';

export interface AppSettings {
	themeId: string;
	fontFamily: string;
	fontSize: number;
	lineHeight: number;
	cursorBlink: boolean;
	opacity: number;
	scrollback: number;
	fileIconStyle: FileIconStyle;
}

export const DEFAULT_SETTINGS: AppSettings = {
	themeId: DEFAULT_THEME_ID,
	fontFamily: DEFAULT_TERMINAL_STYLE.fontFamily,
	fontSize: DEFAULT_TERMINAL_STYLE.fontSize,
	lineHeight: DEFAULT_TERMINAL_STYLE.lineHeight,
	cursorBlink: DEFAULT_TERMINAL_STYLE.cursorBlink,
	opacity: DEFAULT_TERMINAL_STYLE.opacity,
	scrollback: DEFAULT_TERMINAL_STYLE.scrollback,
	fileIconStyle: 'lucide'
};

export const FONT_OPTIONS = [
	"'JetBrains Mono Variable', 'JetBrainsMono Nerd Font', 'Symbols Nerd Font', monospace",
	"'JetBrainsMono Nerd Font', monospace",
	"'JetBrainsMono Nerd Font Mono', 'Symbols Nerd Font Mono', monospace",
	"'Symbols Nerd Font', monospace",
	"'Fira Code', monospace",
	"'Cascadia Code', monospace",
	"'SF Mono', Menlo, monospace",
	'Consolas, monospace',
	"'Ubuntu Mono', monospace",
	'monospace'
];

const STORE_PATH = 'settings.json';
const SETTINGS_KEY = 'settings';
const LOCAL_KEY = 'gibterm.settings';

function clamp(value: number, min: number, max: number, fallback: number): number {
	if (!Number.isFinite(value)) return fallback;
	return Math.min(max, Math.max(min, value));
}

function sanitize(raw: Partial<AppSettings> | null | undefined): AppSettings {
	const input = raw ?? {};
	const themeId = themesHas(input.themeId) ? input.themeId! : DEFAULT_SETTINGS.themeId;
	const fontFamily =
		typeof input.fontFamily === 'string' && input.fontFamily.trim().length > 0
			? input.fontFamily.trim()
			: DEFAULT_SETTINGS.fontFamily;

	return {
		themeId,
		fontFamily,
		fontSize: clamp(Number(input.fontSize), 9, 28, DEFAULT_SETTINGS.fontSize),
		lineHeight: clamp(Number(input.lineHeight), 1, 2, DEFAULT_SETTINGS.lineHeight),
		cursorBlink:
			typeof input.cursorBlink === 'boolean' ? input.cursorBlink : DEFAULT_SETTINGS.cursorBlink,
		opacity: clamp(Number(input.opacity), 0.2, 1, DEFAULT_SETTINGS.opacity),
		scrollback: Math.round(
			clamp(Number(input.scrollback), 500, 200000, DEFAULT_SETTINGS.scrollback)
		),
		fileIconStyle: input.fileIconStyle === 'nerd' ? 'nerd' : 'lucide'
	};
}

function themesHas(id: unknown): id is string {
	return id === DEFAULT_THEME_ID || getTheme(String(id)).id === id;
}

export function applyAppearance(settings: AppSettings): void {
	const theme = getTheme(settings.themeId);
	const root = document.documentElement;
	const vars: Record<string, string> = {
		'--gt-bg': theme.ui.bg,
		'--gt-panel': theme.ui.panel,
		'--gt-elevated': theme.ui.elevated,
		'--gt-sidebar': theme.ui.sidebar,
		'--gt-border': theme.ui.border,
		'--gt-border-strong': theme.ui.borderStrong,
		'--gt-fg': theme.ui.fg,
		'--gt-muted': theme.ui.muted,
		'--gt-subtle': theme.ui.subtle,
		'--gt-accent': theme.ui.accent,
		'--gt-accent-fg': theme.ui.accentFg,
		'--gt-accent-soft': withAlpha(theme.ui.accent, 0.14),
		'--gt-accent-border': withAlpha(theme.ui.accent, 0.45),
		'--gt-danger': theme.ui.danger,
		'--gt-danger-soft': withAlpha(theme.ui.danger, 0.14),
		'--gt-term-bg': withAlpha(String(theme.terminal.background ?? theme.ui.bg), settings.opacity),
		'--gt-font': settings.fontFamily
	};

	for (const [name, value] of Object.entries(vars)) {
		root.style.setProperty(name, value);
	}
	root.style.colorScheme = 'dark';
}

class SettingsStore {
	settings = $state<AppSettings>({ ...DEFAULT_SETTINGS });
	loaded = $state(false);
	saving = $state(false);

	private store: Store | null = null;
	private saveTimer: ReturnType<typeof setTimeout> | null = null;
	private initPromise: Promise<void> | null = null;
	private applyingRemote = false;

	init(): Promise<void> {
		if (!this.initPromise) {
			this.initPromise = this.loadSettings();
		}
		return this.initPromise;
	}

	private async loadSettings(): Promise<void> {
		let loaded: Partial<AppSettings> | null | undefined;
		try {
			this.store = await load(STORE_PATH, { autoSave: false });
			loaded = await this.store.get<Partial<AppSettings>>(SETTINGS_KEY);
			await this.store.onChange((key, value) => {
				if (key !== SETTINGS_KEY) return;
				this.applyRemote(value as Partial<AppSettings> | undefined);
			});
		} catch {
			try {
				const raw = window.localStorage.getItem(LOCAL_KEY);
				loaded = raw ? (JSON.parse(raw) as Partial<AppSettings>) : undefined;
			} catch {
				loaded = undefined;
			}
		}

		this.applyingRemote = true;
		this.settings = sanitize(loaded);
		applyAppearance(this.settings);
		this.applyingRemote = false;
		this.loaded = true;
	}

	private applyRemote(value: Partial<AppSettings> | undefined): void {
		const next = sanitize(value);
		if (JSON.stringify(next) === JSON.stringify(this.settings)) return;
		this.applyingRemote = true;
		this.settings = next;
		applyAppearance(this.settings);
		this.applyingRemote = false;
	}

	update(patch: Partial<AppSettings>): void {
		this.settings = sanitize({ ...this.settings, ...patch });
		applyAppearance(this.settings);
		this.scheduleSave();
	}

	reset(): void {
		this.update({ ...DEFAULT_SETTINGS });
	}

	terminalStyle(): TerminalStyle {
		const s = this.settings;
		return {
			themeId: getTheme(s.themeId).id,
			fontFamily: s.fontFamily,
			fontSize: s.fontSize,
			lineHeight: s.lineHeight,
			cursorBlink: s.cursorBlink,
			opacity: s.opacity,
			scrollback: s.scrollback
		};
	}

	private scheduleSave(): void {
		if (this.applyingRemote) return;
		if (this.saveTimer) clearTimeout(this.saveTimer);
		this.saveTimer = setTimeout(() => {
			this.saveTimer = null;
			void this.save();
		}, 120);
	}

	private async save(): Promise<void> {
		const snapshot = { ...this.settings };
		this.saving = true;
		try {
			if (this.store) {
				await this.store.set(SETTINGS_KEY, snapshot);
				await this.store.save();
			} else {
				window.localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
			}
		} catch (error) {
			console.error('Failed to save settings:', error);
		} finally {
			this.saving = false;
		}
	}
}

export const settingsStore = new SettingsStore();
