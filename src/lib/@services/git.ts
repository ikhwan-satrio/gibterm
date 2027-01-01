import { invoke } from '@tauri-apps/api/core';

export interface GitRepoInfo {
	repoRoot: string;
	branch: string;
	upstream: string | null;
	isDetached: boolean;
}

export interface GitChangedFile {
	path: string;
	originalPath: string | null;
	indexStatus: string;
	worktreeStatus: string;
	staged: boolean;
	unstaged: boolean;
	untracked: boolean;
	statusLabel: string;
}

export interface GitStatusSnapshot {
	repoRoot: string;
	branch: string;
	upstream: string | null;
	ahead: number;
	behind: number;
	isDetached: boolean;
	truncated: boolean;
	changedFiles: GitChangedFile[];
}

export interface GitPanelSnapshot {
	repo: GitRepoInfo | null;
	status: GitStatusSnapshot | null;
}

export interface DiscardEntry {
	path: string;
	untracked: boolean;
}

export interface GitDiffResult {
	diffText: string;
	truncated: boolean;
}

export interface GitDiffContentResult {
	originalContent: string;
	modifiedContent: string;
	isBinary: boolean;
	fallbackPatch: string;
	truncated: boolean;
}

export interface GitCommitResult {
	commitSha: string;
	summary: string;
}

export interface GitLogEntry {
	sha: string;
	shortSha: string;
	author: string;
	authorEmail: string;
	timestampSecs: number;
	parents: string[];
	subject: string;
	filesChanged: number;
	insertions: number;
	deletions: number;
}

export interface GitPushResult {
	remote: string | null;
	branch: string | null;
	pushed: boolean;
}

export interface GitBranchEntry {
	name: string;
	kind: string;
	worktreePath: string | null;
	isHead: boolean;
	isDetached: boolean;
}

export interface GitBranchListResult {
	branches: GitBranchEntry[];
}

const localWorkspace = { kind: 'local' } as const;

export class GitService {
	private invoke<T>(command: string, args: Record<string, unknown>): Promise<T> {
		return invoke<T>(command, { ...args, workspace: localWorkspace });
	}

	panelSnapshot(cwd: string): Promise<GitPanelSnapshot> {
		return this.invoke('git_panel_snapshot', { cwd });
	}

	stage(repoRoot: string, paths: string[]): Promise<void> {
		return this.invoke('git_stage', { repoRoot, paths });
	}

	unstage(repoRoot: string, paths: string[]): Promise<void> {
		return this.invoke('git_unstage', { repoRoot, paths });
	}

	discard(repoRoot: string, entries: DiscardEntry[]): Promise<void> {
		return this.invoke('git_discard', { repoRoot, entries });
	}

	commit(repoRoot: string, message: string): Promise<GitCommitResult> {
		return this.invoke('git_commit', { repoRoot, message });
	}

	fetch(repoRoot: string): Promise<void> {
		return this.invoke('git_fetch', { repoRoot });
	}

	pullFfOnly(repoRoot: string): Promise<void> {
		return this.invoke('git_pull_ff_only', { repoRoot });
	}

	push(repoRoot: string): Promise<GitPushResult> {
		return this.invoke('git_push', { repoRoot });
	}

	diffContent(
		repoRoot: string,
		path: string,
		staged: boolean,
		originalPath: string | null
	): Promise<GitDiffContentResult> {
		return this.invoke('git_diff_content', { repoRoot, path, staged, originalPath });
	}

	log(repoRoot: string, limit = 30, beforeSha: string | null = null): Promise<GitLogEntry[]> {
		return this.invoke('git_log', { repoRoot, limit, beforeSha });
	}

	showCommit(repoRoot: string, sha: string): Promise<GitDiffResult> {
		return this.invoke('git_show_commit', { repoRoot, sha });
	}

	listBranches(repoRoot: string): Promise<GitBranchListResult> {
		return this.invoke('git_list_branches', { repoRoot });
	}

	checkoutBranch(repoRoot: string, branch: string): Promise<void> {
		return this.invoke('git_checkout_branch', { repoRoot, branch });
	}
}

export const gitService = new GitService();
