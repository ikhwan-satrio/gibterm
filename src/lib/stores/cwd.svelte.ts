import {
	buildTree,
	copyPaths,
	createDir as fsCreateDir,
	createFile as fsCreateFile,
	deletePath,
	renamePath,
	type FileEntry,
	type TreeNode
} from '$lib/@services/fs';

export type { FileEntry, TreeNode };

type ClipboardAction = 'copy' | 'cut';

interface ClipboardEntry {
	path: string;
	action: ClipboardAction;
}

class CwdStore {
	cwd = $state('~');
	nodes = $state<TreeNode[]>([]);
	clipboard: ClipboardEntry[] = $state([]);
	private refreshSeq = 0;

	async refresh(): Promise<void> {
		const seq = ++this.refreshSeq;
		const path = this.cwd;
		try {
			const nodes = await buildTree(path);
			if (seq !== this.refreshSeq || path !== this.cwd) return;
			this.nodes = nodes;
		} catch (error) {
			if (seq === this.refreshSeq) console.error('Failed to read directory:', error);
		}
	}

	setCwd(path: string): void {
		if (path === this.cwd) return;
		this.cwd = path;
		void this.refresh();
	}

	copy(paths: string[]): void {
		this.clipboard = paths.map((path) => ({ path, action: 'copy' }));
	}

	cut(paths: string[]): void {
		this.clipboard = paths.map((path) => ({ path, action: 'cut' }));
	}

	clearClipboard(): void {
		this.clipboard = [];
	}

	get hasClipboard(): boolean {
		return this.clipboard.length > 0;
	}

	async createFile(path: string): Promise<void> {
		await fsCreateFile(path);
		await this.refresh();
	}

	async createDir(path: string): Promise<void> {
		await fsCreateDir(path);
		await this.refresh();
	}

	async rename(from: string, to: string): Promise<void> {
		await renamePath(from, to);
		await this.refresh();
	}

	async delete(path: string): Promise<void> {
		await deletePath(path);
		await this.refresh();
	}

	async copyEntries(sources: string[], destDir: string): Promise<void> {
		await copyPaths(sources, destDir);
		await this.refresh();
	}

	async move(from: string, to: string): Promise<void> {
		await renamePath(from, to);
		await this.refresh();
	}

	async pasteClipboard(): Promise<void> {
		const entries = this.clipboard;
		if (entries.length === 0) return;

		for (const entry of entries) {
			const fileName = entry.path.split('/').pop() || '';
			const destPath = `${this.cwd}/${fileName}`;
			if (entry.action === 'copy') {
				await copyPaths([entry.path], this.cwd);
			} else {
				await renamePath(entry.path, destPath);
			}
		}

		this.clearClipboard();
		await this.refresh();
	}

	async toggleDir(node: TreeNode): Promise<void> {
		if (node.entry.kind !== 'dir') return;

		if (!node.loaded) {
			node.children = await buildTree(node.path);
			node.loaded = true;
		}
		node.expanded = !node.expanded;
	}
}

export const cwdStore = new CwdStore();
