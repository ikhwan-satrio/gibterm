import { invoke } from '@tauri-apps/api/core';

export interface FileEntry {
	name: string;
	kind: 'file' | 'dir' | 'symlink';
	size: number;
	mtime: number;
	gitignored: boolean;
}

export interface TreeNode {
	entry: FileEntry;
	expanded: boolean;
	children: TreeNode[];
	loaded: boolean;
	path: string;
}

const LOCAL_WORKSPACE = { kind: 'local' } as const;

export async function readDir(path: string): Promise<FileEntry[]> {
	return invoke<FileEntry[]>('fs_read_dir', {
		path,
		showHidden: true,
		gitDecorations: true,
		workspace: LOCAL_WORKSPACE
	});
}

export async function buildTree(path: string): Promise<TreeNode[]> {
	const entries = await readDir(path);
	return entries.map((entry) => ({
		entry,
		expanded: false,
		children: [],
		loaded: false,
		path: `${path}/${entry.name}`
	}));
}

export async function createFile(path: string): Promise<void> {
	await invoke('fs_create_file', { path, workspace: LOCAL_WORKSPACE });
}

export async function createDir(path: string): Promise<void> {
	await invoke('fs_create_dir', { path, workspace: LOCAL_WORKSPACE });
}

export async function renamePath(from: string, to: string): Promise<void> {
	await invoke('fs_rename', { from, to, workspace: LOCAL_WORKSPACE });
}

export async function deletePath(path: string): Promise<void> {
	await invoke('fs_delete', { path, workspace: LOCAL_WORKSPACE });
}

export async function copyPaths(sources: string[], destDir: string): Promise<void> {
	await invoke('fs_copy', { sources, destDir, workspace: LOCAL_WORKSPACE });
}
