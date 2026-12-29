import type { PtyCommand } from '$lib/composables/pty';

export interface Tab {
	id: string;
	title: string;
	cwd: string;
	active: boolean;
	kind?: 'terminal' | 'editor' | 'ssh';
	command?: PtyCommand | null;
	closeOnExit?: boolean;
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
	kind?: 'terminal' | 'editor' | 'ssh';
	command?: PtyCommand | null;
	closeOnExit?: boolean;
}

let counter = 0;

function createId(): string {
	return `tab-${++counter}-${Date.now()}`;
}

class TabStore {
	tabs = $state<Tab[]>([
		{ id: createId(), title: 'Terminal', cwd: '~', active: true, kind: 'terminal' }
	]);

	get activeTab(): Tab | undefined {
		return this.tabs.find((t) => t.active);
	}

	addTab(options: AddTabOptions = {}): Tab {
		const tab: Tab = {
			id: createId(),
			title: options.title ?? 'Terminal',
			cwd: options.cwd ?? '~',
			active: false,
			kind: options.kind ?? 'terminal',
			command: options.command ?? null,
			closeOnExit: options.closeOnExit ?? false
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

	updateCwd(id: string, cwd: string): void {
		const tab = this.tabs.find((t) => t.id === id);
		if (tab) {
			tab.cwd = cwd;
			tab.title = cwd.split('/').pop() || cwd;
		}
	}
}

export const tabStore = new TabStore();
