export type SidebarView = 'files' | 'git';

export const SIDEBAR_MIN_WIDTH = 180;
export const SIDEBAR_MAX_WIDTH = 520;
export const DEFAULT_SIDEBAR_WIDTH = 240;

export function createToggleState() {
	let sidebarOpen = $state(true);
	let sidebarView = $state<SidebarView>('files');
	let sidebarWidth = $state(DEFAULT_SIDEBAR_WIDTH);
	let sshOpen = $state(false);
	let keybindsOpen = $state(false);
	let emojiOpen = $state(false);

	return {
		get sidebarOpen() {
			return sidebarOpen;
		},
		set sidebarOpen(v: boolean) {
			sidebarOpen = v;
		},

		get sidebarView() {
			return sidebarView;
		},
		set sidebarView(v: SidebarView) {
			sidebarView = v;
		},
		setSidebarView(view: SidebarView) {
			sidebarView = view;
			sidebarOpen = true;
		},

		get sidebarWidth() {
			return sidebarWidth;
		},
		set sidebarWidth(v: number) {
			if (!Number.isFinite(v)) return;
			sidebarWidth = Math.round(Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, v)));
		},
		setSidebarWidth(v: number) {
			if (!Number.isFinite(v)) return;
			sidebarWidth = Math.round(Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, v)));
		},

		get sshOpen() {
			return sshOpen;
		},
		set sshOpen(v: boolean) {
			sshOpen = v;
		},

		get keybindsOpen() {
			return keybindsOpen;
		},
		set keybindsOpen(v: boolean) {
			keybindsOpen = v;
		},

		get emojiOpen() {
			return emojiOpen;
		},
		set emojiOpen(v: boolean) {
			emojiOpen = v;
		},

		toggleSidebar() {
			sidebarOpen = !sidebarOpen;
		}
	};
}

export const togglesStore = createToggleState();
