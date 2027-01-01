import type { GitStatusSnapshot } from '$lib/@services/git';

export function fileName(path: string): string {
	return path.split('/').pop() ?? path;
}

export function dirName(path: string): string {
	const parts = path.split('/');
	return parts.length > 1 ? parts.slice(0, -1).join('/') : '';
}

export function branchLabel(status: GitStatusSnapshot | null): string {
	if (!status) return '—';
	if (status.isDetached) return 'detached';
	return status.branch || 'HEAD';
}

export function relativeTime(secs: number): string {
	const diff = Math.max(0, Date.now() / 1000 - secs);
	if (diff < 60) return 'just now';
	if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
	if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
	if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`;
	return new Date(secs * 1000).toLocaleDateString();
}

export function clockTime(timestamp: number): string {
	return new Date(timestamp).toLocaleTimeString([], {
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	});
}

export function statusTone(label: string): string {
	if (label === 'Untracked' || label === 'Added' || label === 'Copied') return 'text-[#3fb950]';
	if (label === 'Deleted' || label === 'Unmerged') return 'text-[#f85149]';
	if (label === 'Renamed') return 'text-[var(--gt-accent)]';
	return 'text-[#d29922]';
}
