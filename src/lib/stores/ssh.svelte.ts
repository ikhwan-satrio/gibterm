import { load, type Store } from '@tauri-apps/plugin-store';
import {
	sshConnectionKey,
	type RecentConnection,
	type SavedHost,
	type SshConfigHost,
	type SshConnection
} from '$lib/ssh-config';

const STORE_PATH = 'ssh.json';
const STORE_KEY = 'ssh';
const LOCAL_KEY = 'gibterm.ssh';
const RECENT_LIMIT = 12;

interface PersistedSsh {
	saved: SavedHost[];
	recent: RecentConnection[];
}

function cleanText(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

function cleanPort(value: unknown): number {
	const port = Number(value);
	return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : 22;
}

function cleanConnection(raw: Partial<SshConnection>): SshConnection | null {
	const host = cleanText(raw.host);
	if (!host) return null;
	return {
		host,
		user: cleanText(raw.user),
		port: cleanPort(raw.port),
		identityFile: cleanText(raw.identityFile),
		name: cleanText(raw.name)
	};
}

function sanitizeSaved(raw: unknown): SavedHost[] {
	if (!Array.isArray(raw)) return [];
	const result: SavedHost[] = [];
	const ids = new Set<string>();
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const entry = item as Partial<SavedHost>;
		const connection = cleanConnection(entry);
		if (!connection) continue;
		const id =
			typeof entry.id === 'string' && entry.id.trim() ? entry.id : `ssh-${crypto.randomUUID()}`;
		if (ids.has(id)) continue;
		ids.add(id);
		result.push({
			...connection,
			id,
			favorite: entry.favorite === true,
			createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
			lastUsedAt: typeof entry.lastUsedAt === 'number' ? entry.lastUsedAt : undefined
		});
	}
	return result;
}

function sanitizeRecent(raw: unknown): RecentConnection[] {
	if (!Array.isArray(raw)) return [];
	const result: RecentConnection[] = [];
	const keys = new Set<string>();
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const entry = item as Partial<RecentConnection>;
		const connection = cleanConnection(entry);
		if (!connection) continue;
		const key = sshConnectionKey(connection);
		if (keys.has(key)) continue;
		keys.add(key);
		result.push({
			...connection,
			key,
			usedAt: typeof entry.usedAt === 'number' ? entry.usedAt : Date.now()
		});
		if (result.length >= RECENT_LIMIT) break;
	}
	return result;
}

function uniqueHostId(): string {
	return `ssh-${crypto.randomUUID()}`;
}

class SshStore {
	saved = $state<SavedHost[]>([]);
	recent = $state<RecentConnection[]>([]);
	loaded = $state(false);
	saving = $state(false);

	private store: Store | null = null;
	private saveTimer: ReturnType<typeof setTimeout> | null = null;
	private initPromise: Promise<void> | null = null;

	init(): Promise<void> {
		if (!this.initPromise) this.initPromise = this.loadData();
		return this.initPromise;
	}

	private async loadData(): Promise<void> {
		let data: Partial<PersistedSsh> | null | undefined;
		try {
			this.store = await load(STORE_PATH, { autoSave: false });
			data = await this.store.get<Partial<PersistedSsh>>(STORE_KEY);
		} catch {
			try {
				const raw = window.localStorage.getItem(LOCAL_KEY);
				data = raw ? (JSON.parse(raw) as Partial<PersistedSsh>) : undefined;
			} catch {
				data = undefined;
			}
		}
		this.saved = sanitizeSaved(data?.saved);
		this.recent = sanitizeRecent(data?.recent);
		this.loaded = true;
	}

	upsertHost(input: SshConnection & { id?: string; favorite?: boolean }): SavedHost {
		const connection = cleanConnection(input) ?? {
			host: input.host,
			port: cleanPort(input.port)
		};
		const existingById = input.id ? this.saved.find((host) => host.id === input.id) : undefined;
		const existing =
			existingById ??
			this.saved.find((host) => sshConnectionKey(host) === sshConnectionKey(connection));
		if (existing) {
			const updated: SavedHost = {
				...existing,
				...connection,
				name: existingById ? connection.name : (connection.name ?? existing.name),
				favorite: input.favorite ?? existing.favorite
			};
			this.saved = this.saved.map((host) => (host.id === existing.id ? updated : host));
			this.persist();
			return updated;
		}
		const created: SavedHost = {
			...connection,
			id: uniqueHostId(),
			favorite: input.favorite ?? false,
			createdAt: Date.now()
		};
		this.saved = [...this.saved, created];
		this.persist();
		return created;
	}

	deleteHost(id: string): void {
		this.saved = this.saved.filter((host) => host.id !== id);
		this.persist();
	}

	toggleFavorite(id: string): void {
		this.saved = this.saved.map((host) =>
			host.id === id ? { ...host, favorite: !host.favorite } : host
		);
		this.persist();
	}

	markUsed(id: string): void {
		this.saved = this.saved.map((host) =>
			host.id === id ? { ...host, lastUsedAt: Date.now() } : host
		);
		this.persist();
	}

	recordRecent(connection: SshConnection): void {
		const cleaned = cleanConnection(connection);
		if (!cleaned) return;
		const key = sshConnectionKey(cleaned);
		const entry: RecentConnection = { ...cleaned, key, usedAt: Date.now() };
		this.recent = [entry, ...this.recent.filter((item) => item.key !== key)].slice(0, RECENT_LIMIT);
		this.persist();
	}

	importHosts(hosts: SshConfigHost[]): number {
		const names = new Set(
			this.saved.map((host) => (host.name ?? '').trim().toLowerCase()).filter(Boolean)
		);
		const keys = new Set(this.saved.map((host) => sshConnectionKey(host)));
		const additions: SavedHost[] = [];

		for (const config of hosts) {
			const name = cleanText(config.alias);
			const host = cleanText(config.hostName) ?? name;
			if (!name || !host) continue;
			const connection: SshConnection = {
				host,
				user: cleanText(config.user),
				port: cleanPort(config.port),
				identityFile: cleanText(config.identityFile),
				name
			};
			const normalizedName = name.toLowerCase();
			const key = sshConnectionKey(connection);
			if (names.has(normalizedName) || keys.has(key)) continue;
			names.add(normalizedName);
			keys.add(key);
			additions.push({
				...connection,
				id: uniqueHostId(),
				favorite: false,
				createdAt: Date.now()
			});
		}

		if (additions.length > 0) {
			this.saved = [...this.saved, ...additions];
			this.persist();
		}
		return additions.length;
	}

	private snapshot(): PersistedSsh {
		return {
			saved: this.saved.map((host) => ({ ...host })),
			recent: this.recent.map((item) => ({ ...item }))
		};
	}

	private persist(): void {
		if (this.saveTimer) clearTimeout(this.saveTimer);
		this.saveTimer = setTimeout(() => {
			this.saveTimer = null;
			void this.save();
		}, 120);
	}

	private async save(): Promise<void> {
		const snapshot = this.snapshot();
		this.saving = true;
		try {
			if (this.store) {
				await this.store.set(STORE_KEY, snapshot);
				await this.store.save();
			} else {
				window.localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
			}
		} catch (error) {
			console.error('Failed to save SSH connections:', error);
		} finally {
			this.saving = false;
		}
	}
}

export const sshStore = new SshStore();
