import type { PtyCommand } from '$lib/composables/pty';

export type PaneKind = 'terminal' | 'editor' | 'ssh';

export interface Pane {
	id: string;
	title: string;
	cwd: string;
	kind: PaneKind;
	command?: PtyCommand | null;
	closeOnExit: boolean;
}

export interface Tab {
	id: string;
	panes: Pane[];
	activePaneId: string;
	layout: 'single' | 'row' | 'column';
	active: boolean;
}

export interface EditorLaunch {
	program: string;
	args: string[];
	cwd: string;
	title: string;
}

interface AddTabOptions {
	title?: string;
	cwd?: string;
	kind?: PaneKind;
	command?: PtyCommand | null;
	closeOnExit?: boolean;
}

let counter = 0;

function createId(prefix: string): string {
	return `${prefix}-${++counter}-${Date.now()}`;
}

function cwdTitle(cwd: string): string {
	return cwd.split('/').pop() || cwd;
}

function createPane(options: AddTabOptions = {}): Pane {
	const cwd = options.cwd ?? '~';
	return {
		id: createId('pane'),
		title: options.title ?? (cwd === '~' ? 'Terminal' : cwdTitle(cwd)),
		cwd,
		kind: options.kind ?? 'terminal',
		command: options.command ?? null,
		closeOnExit: options.closeOnExit ?? false
	};
}

export function activePaneOf(tab: Tab | undefined): Pane | undefined {
	return tab?.panes.find((pane) => pane.id === tab.activePaneId) ?? tab?.panes[0];
}

class TabStore {
	private initialPane = createPane({ title: 'Terminal', cwd: '~' });

	tabs = $state<Tab[]>([
		{
			id: createId('tab'),
			panes: [this.initialPane],
			activePaneId: this.initialPane.id,
			layout: 'single',
			active: true
		}
	]);

	get activeTab(): Tab | undefined {
		return this.tabs.find((t) => t.active);
	}

	get activePane(): Pane | undefined {
		return activePaneOf(this.activeTab);
	}

	addTab(options: AddTabOptions = {}): Tab {
		const pane = createPane(options);
		const tab: Tab = {
			id: createId('tab'),
			panes: [pane],
			activePaneId: pane.id,
			layout: 'single',
			active: false
		};
		for (const t of this.tabs) t.active = false;
		tab.active = true;
		this.tabs.push(tab);
		return tab;
	}

	addEditorTab(launch: EditorLaunch): Tab {
		return this.addTab({
			title: launch.title,
			cwd: launch.cwd,
			kind: 'editor',
			command: { program: launch.program, args: launch.args },
			closeOnExit: true
		});
	}

	closeTab(id: string): void {
		const idx = this.tabs.findIndex((t) => t.id === id);
		if (idx === -1) return;
		this.tabs.splice(idx, 1);
		if (this.tabs.length === 0) {
			this.addTab();
			return;
		}
		if (this.tabs.every((t) => !t.active)) {
			this.tabs[Math.min(idx, this.tabs.length - 1)].active = true;
		}
	}

	setActive(id: string): void {
		for (const t of this.tabs) t.active = t.id === id;
	}

	closeActiveTab(): void {
		const active = this.activeTab;
		if (active) this.closeTab(active.id);
	}

	activateRelative(delta: number): void {
		if (this.tabs.length < 2) return;
		const index = this.tabs.findIndex((t) => t.active);
		const next = (index + delta + this.tabs.length) % this.tabs.length;
		this.setActive(this.tabs[next].id);
	}

	findPane(paneId: string): Pane | undefined {
		for (const tab of this.tabs) {
			const pane = tab.panes.find((p) => p.id === paneId);
			if (pane) return pane;
		}
		return undefined;
	}

	setActivePane(tabId: string, paneId: string): void {
		const tab = this.tabs.find((t) => t.id === tabId);
		if (!tab || !tab.panes.some((p) => p.id === paneId)) return;
		tab.activePaneId = paneId;
		if (!tab.active) this.setActive(tabId);
	}

	splitActive(direction: 'row' | 'column'): Pane | undefined {
		const tab = this.activeTab;
		const active = activePaneOf(tab);
		if (!tab || !active || active.kind === 'editor') return undefined;
		if (tab.panes.length >= 2) {
			tab.layout = direction;
			return active;
		}

		const pane = createPane({
			title: 'Terminal',
			cwd: active.cwd || '~',
			kind: 'terminal',
			closeOnExit: false
		});
		tab.panes.push(pane);
		tab.layout = direction;
		tab.activePaneId = pane.id;
		return pane;
	}

	closePane(paneId: string): void {
		const tab = this.tabs.find((t) => t.panes.some((p) => p.id === paneId));
		if (!tab) return;
		const idx = tab.panes.findIndex((p) => p.id === paneId);
		if (tab.panes.length <= 1) {
			this.closeTab(tab.id);
			return;
		}
		tab.panes.splice(idx, 1);
		if (tab.activePaneId === paneId) {
			tab.activePaneId = tab.panes[Math.min(idx, tab.panes.length - 1)].id;
		}
		if (tab.panes.length === 1) tab.layout = 'single';
	}

	focusRelativePane(delta: number): void {
		const tab = this.activeTab;
		if (!tab || tab.panes.length < 2) return;
		const index = tab.panes.findIndex((p) => p.id === tab.activePaneId);
		const next = (index + delta + tab.panes.length) % tab.panes.length;
		tab.activePaneId = tab.panes[next].id;
	}

	updatePaneCwd(paneId: string, cwd: string): void {
		const pane = this.findPane(paneId);
		if (!pane) return;
		pane.cwd = cwd;
		if (pane.kind === 'terminal') pane.title = cwdTitle(cwd);
	}

	activateNumber(num: number, isLast = false): void {
		if (this.tabs.length === 0) return;

		if (isLast) {
			const last = this.tabs.at(-1);
			if (last) this.setActive(last.id);
			return;
		}

		const tab = this.tabs[num - 1];
		if (tab) this.setActive(tab.id);
	}

}

export const tabStore = new TabStore();
