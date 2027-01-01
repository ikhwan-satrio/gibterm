import {
	gitService,
	type DiscardEntry,
	type GitBranchEntry,
	type GitChangedFile,
	type GitLogEntry,
	type GitRepoInfo,
	type GitStatusSnapshot
} from '$lib/@services/git';

export function formatGitError(error: unknown): string {
	if (error instanceof Error) return error.message;
	if (typeof error === 'string') return error;
	try {
		return JSON.stringify(error);
	} catch {
		return String(error);
	}
}

export type GitActivityKind =
	'stage' | 'unstage' | 'discard' | 'commit' | 'fetch' | 'pull' | 'push' | 'checkout';

export type GitActivityStatus = 'running' | 'success' | 'error';

export interface GitActivity {
	id: number;
	kind: GitActivityKind;
	label: string;
	detail: string;
	branch: string;
	timestamp: number;
	status: GitActivityStatus;
	output: string;
}

const ACTIVITY_LABELS: Record<GitActivityKind, string> = {
	stage: 'Stage',
	unstage: 'Unstage',
	discard: 'Discard',
	commit: 'Commit',
	fetch: 'Fetch',
	pull: 'Pull',
	push: 'Push',
	checkout: 'Checkout'
};

class GitStore {
	cwd = $state('');
	repo = $state<GitRepoInfo | null>(null);
	status = $state<GitStatusSnapshot | null>(null);
	loading = $state(false);
	refreshing = $state(false);
	error = $state<string | null>(null);
	actionError = $state<string | null>(null);
	busyAction = $state<string | null>(null);
	activities = $state<GitActivity[]>([]);

	log = $state<GitLogEntry[]>([]);
	logLoading = $state(false);
	branches = $state<GitBranchEntry[]>([]);
	branchesLoading = $state(false);

	diffOpen = $state(false);
	diffLoading = $state(false);
	diffTitle = $state('');
	diffSubtitle = $state('');
	diffText = $state('');
	diffIsBinary = $state(false);
	diffTruncated = $state(false);

	private requestSeq = 0;
	private logRequestSeq = 0;
	private diffRequestSeq = 0;
	private activitySeq = 0;
	private lastRepoRoot = '';
	private watchTimer: ReturnType<typeof setInterval> | null = null;

	get changedCount(): number {
		return this.status?.changedFiles.length ?? 0;
	}

	get stagedFiles(): GitChangedFile[] {
		return this.status?.changedFiles.filter((file) => file.staged) ?? [];
	}

	get unstagedFiles(): GitChangedFile[] {
		return this.status?.changedFiles.filter((file) => file.unstaged) ?? [];
	}

	setCwd(path: string): void {
		if (!path || path === this.cwd) return;
		this.cwd = path;
		this.requestSeq += 1;
		this.logRequestSeq += 1;
		this.repo = null;
		this.status = null;
		this.log = [];
		this.branches = [];
		this.error = null;
		this.actionError = null;
		this.lastRepoRoot = '';
		this.closeDiff();
		void this.refresh(false);
	}

	startWatching(): () => void {
		if (this.watchTimer) return () => {};
		this.watchTimer = setInterval(() => {
			if (typeof document !== 'undefined' && document.hidden) return;
			if (!this.busyAction) void this.refresh(true);
		}, 5000);
		return () => {
			if (this.watchTimer) {
				clearInterval(this.watchTimer);
				this.watchTimer = null;
			}
		};
	}

	async refresh(silent = true): Promise<void> {
		if (!this.cwd) return;
		if (silent && (this.refreshing || this.busyAction)) return;
		const seq = ++this.requestSeq;
		this.refreshing = true;
		if (!silent) this.loading = true;
		try {
			const snapshot = await gitService.panelSnapshot(this.cwd);
			if (seq !== this.requestSeq) return;
			this.error = null;
			this.repo = snapshot.repo;
			this.status = snapshot.status;
			if (snapshot.repo) {
				if (snapshot.repo.repoRoot !== this.lastRepoRoot) {
					this.lastRepoRoot = snapshot.repo.repoRoot;
					this.log = [];
					this.branches = [];
					this.activities = [];
					void this.loadLog(true);
				}
			} else {
				this.lastRepoRoot = '';
				this.log = [];
				this.branches = [];
				this.activities = [];
			}
		} catch (error) {
			if (seq !== this.requestSeq) return;
			this.error = formatGitError(error);
			if (!silent) {
				this.repo = null;
				this.status = null;
			}
		} finally {
			if (seq === this.requestSeq) {
				this.refreshing = false;
				this.loading = false;
			}
		}
	}

	private updateActivity(id: number, patch: Partial<Pick<GitActivity, 'status' | 'output'>>): void {
		this.activities = this.activities.map((activity) =>
			activity.id === id ? { ...activity, ...patch } : activity
		);
	}

	private async mutate(
		kind: GitActivityKind,
		detail: string,
		work: (repoRoot: string) => Promise<string>,
		reloadLog = false
	): Promise<boolean> {
		const repoRoot = this.repo?.repoRoot;
		if (!repoRoot || this.busyAction) return false;
		const id = ++this.activitySeq;
		const branch = this.status?.isDetached
			? 'detached'
			: this.status?.branch || this.repo?.branch || '';
		this.busyAction = kind;
		this.actionError = null;
		const activity: GitActivity = {
			id,
			kind,
			label: ACTIVITY_LABELS[kind],
			detail,
			branch,
			timestamp: Date.now(),
			status: 'running',
			output: ''
		};
		this.activities = [activity, ...this.activities].slice(0, 100);
		try {
			const output = await work(repoRoot);
			this.updateActivity(id, { status: 'success', output });
			await this.refresh(false);
			if (reloadLog) await this.loadLog(true);
			return true;
		} catch (error) {
			const message = formatGitError(error);
			this.updateActivity(id, { status: 'error', output: message });
			this.actionError = message;
			return false;
		} finally {
			this.busyAction = null;
		}
	}

	stage(paths: string[]): Promise<boolean> {
		const detail = paths.length === 1 ? paths[0] : `${paths.length} files`;
		return this.mutate('stage', detail, async (repoRoot) => {
			await gitService.stage(repoRoot, paths);
			return `Staged ${paths.length} ${paths.length === 1 ? 'file' : 'files'}`;
		});
	}

	unstage(paths: string[]): Promise<boolean> {
		const detail = paths.length === 1 ? paths[0] : `${paths.length} files`;
		return this.mutate('unstage', detail, async (repoRoot) => {
			await gitService.unstage(repoRoot, paths);
			return `Unstaged ${paths.length} ${paths.length === 1 ? 'file' : 'files'}`;
		});
	}

	discard(entries: DiscardEntry[]): Promise<boolean> {
		const detail = entries.length === 1 ? entries[0].path : `${entries.length} files`;
		return this.mutate('discard', detail, async (repoRoot) => {
			await gitService.discard(repoRoot, entries);
			return `Discarded changes in ${entries.length} ${entries.length === 1 ? 'file' : 'files'}`;
		});
	}

	commit(message: string): Promise<boolean> {
		const trimmed = message.trim();
		if (!trimmed) return Promise.resolve(false);
		const detail = trimmed.replace(/\s+/g, ' ');
		return this.mutate(
			'commit',
			detail,
			async (repoRoot) => {
				const result = await gitService.commit(repoRoot, message);
				return `${result.commitSha.slice(0, 7)} ${result.summary}`;
			},
			true
		);
	}

	fetch(): Promise<boolean> {
		const upstream = this.status?.upstream ?? '';
		return this.mutate('fetch', upstream || 'all remotes', async (repoRoot) => {
			await gitService.fetch(repoRoot);
			return upstream ? `Fetched ${upstream}` : 'Fetched remotes';
		});
	}

	pull(): Promise<boolean> {
		const upstream = this.status?.upstream ?? '';
		return this.mutate(
			'pull',
			upstream || 'fast-forward only',
			async (repoRoot) => {
				await gitService.pullFfOnly(repoRoot);
				return upstream ? `Fast-forwarded ${upstream}` : 'Fast-forwarded';
			},
			true
		);
	}

	push(): Promise<boolean> {
		const upstream = this.status?.upstream ?? '';
		return this.mutate('push', upstream || 'upstream', async (repoRoot) => {
			const result = await gitService.push(repoRoot);
			const target =
				result.remote && result.branch ? `${result.remote}/${result.branch}` : upstream;
			return target ? `Pushed to ${target}` : 'Pushed';
		});
	}

	checkoutBranch(branch: string): Promise<boolean> {
		return this.mutate(
			'checkout',
			branch,
			async (repoRoot) => {
				await gitService.checkoutBranch(repoRoot, branch);
				return `Switched to ${branch}`;
			},
			true
		);
	}

	async loadLog(force = false): Promise<void> {
		const repoRoot = this.repo?.repoRoot;
		if (!repoRoot) return;
		if (this.logLoading && !force) return;
		const seq = ++this.logRequestSeq;
		this.logLoading = true;
		try {
			const entries = await gitService.log(repoRoot, 30);
			if (seq !== this.logRequestSeq) return;
			this.log = entries;
		} catch (error) {
			if (seq !== this.logRequestSeq) return;
			this.actionError = formatGitError(error);
		} finally {
			if (seq === this.logRequestSeq) this.logLoading = false;
		}
	}

	async loadBranches(): Promise<void> {
		const repoRoot = this.repo?.repoRoot;
		if (!repoRoot || this.branchesLoading) return;
		this.branchesLoading = true;
		try {
			const result = await gitService.listBranches(repoRoot);
			this.branches = result.branches;
		} catch (error) {
			this.actionError = formatGitError(error);
		} finally {
			this.branchesLoading = false;
		}
	}

	async showFileDiff(file: GitChangedFile, staged: boolean): Promise<void> {
		const repoRoot = this.repo?.repoRoot;
		if (!repoRoot) return;
		const seq = ++this.diffRequestSeq;
		this.diffOpen = true;
		this.diffLoading = true;
		this.diffTitle = file.path;
		this.diffSubtitle = `${staged ? 'Staged' : file.untracked ? 'Untracked' : 'Working tree'} · ${file.statusLabel}`;
		this.diffText = '';
		this.diffIsBinary = false;
		this.diffTruncated = false;
		try {
			const result = await gitService.diffContent(repoRoot, file.path, staged, file.originalPath);
			if (seq !== this.diffRequestSeq) return;
			this.diffIsBinary = result.isBinary;
			this.diffTruncated = result.truncated;
			if (result.isBinary) {
				this.diffText = 'Binary file — diff preview unavailable.';
			} else if (result.fallbackPatch.trim()) {
				this.diffText = result.fallbackPatch;
			} else if (!result.originalContent && result.modifiedContent) {
				this.diffText = result.modifiedContent
					.split('\n')
					.map((line) => `+${line}`)
					.join('\n');
			} else if (!result.modifiedContent && result.originalContent) {
				this.diffText = result.originalContent
					.split('\n')
					.map((line) => `-${line}`)
					.join('\n');
			} else {
				this.diffText = 'No changes to display.';
			}
		} catch (error) {
			if (seq !== this.diffRequestSeq) return;
			this.diffText = formatGitError(error);
		} finally {
			if (seq === this.diffRequestSeq) this.diffLoading = false;
		}
	}

	async showCommitDiff(entry: GitLogEntry): Promise<void> {
		const repoRoot = this.repo?.repoRoot;
		if (!repoRoot) return;
		const seq = ++this.diffRequestSeq;
		this.diffOpen = true;
		this.diffLoading = true;
		this.diffTitle = entry.subject;
		this.diffSubtitle = `${entry.shortSha} · ${entry.author}`;
		this.diffText = '';
		this.diffIsBinary = false;
		this.diffTruncated = false;
		try {
			const result = await gitService.showCommit(repoRoot, entry.sha);
			if (seq !== this.diffRequestSeq) return;
			this.diffTruncated = result.truncated;
			this.diffText = result.diffText.trim() ? result.diffText : 'No diff available.';
		} catch (error) {
			if (seq !== this.diffRequestSeq) return;
			this.diffText = formatGitError(error);
		} finally {
			if (seq === this.diffRequestSeq) this.diffLoading = false;
		}
	}

	closeDiff(): void {
		this.diffRequestSeq += 1;
		this.diffOpen = false;
		this.diffLoading = false;
		this.diffTitle = '';
		this.diffSubtitle = '';
		this.diffText = '';
		this.diffIsBinary = false;
		this.diffTruncated = false;
	}

	dismissActionError(): void {
		this.actionError = null;
	}
}

export const gitStore = new GitStore();
