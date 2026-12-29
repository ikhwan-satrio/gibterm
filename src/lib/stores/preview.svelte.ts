import { convertFileSrc, invoke } from '@tauri-apps/api/core';

class PreviewStore {
	name = $state('');
	url = $state<string | null>(null);
	error = $state<string | null>(null);
	private token = 0;

	get isOpen(): boolean {
		return this.name !== '';
	}

	async open(path: string, name: string): Promise<void> {
		const token = ++this.token;
		this.name = name;
		this.url = null;
		this.error = null;
		try {
			const canonical = await invoke<string>('fs_canonicalize', {
				path,
				workspace: { kind: 'local' }
			});
			if (token !== this.token) return;
			this.url = convertFileSrc(canonical);
		} catch (err) {
			if (token !== this.token) return;
			this.error = typeof err === 'string' ? err : err instanceof Error ? err.message : String(err);
		}
	}

	close(): void {
		this.token++;
		this.name = '';
		this.url = null;
		this.error = null;
	}
}

export const previewStore = new PreviewStore();
