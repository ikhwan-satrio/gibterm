export interface SshConnection {
	host: string;
	user?: string;
	port: number;
	identityFile?: string;
	name?: string;
}

export interface SavedHost extends SshConnection {
	id: string;
	favorite: boolean;
	createdAt: number;
	lastUsedAt?: number;
}

export interface RecentConnection extends SshConnection {
	key: string;
	usedAt: number;
}

export interface SshConfigHost {
	alias: string;
	hostName: string;
	user?: string | null;
	port?: number | null;
	identityFile?: string | null;
}

export function sshConnectionKey(connection: SshConnection): string {
	return [
		connection.host.trim().toLowerCase(),
		(connection.user ?? '').trim().toLowerCase(),
		connection.port || 22
	].join('|');
}

export function sshDestination(connection: SshConnection): string {
	const user = connection.user?.trim();
	return user ? `${user}@${connection.host}` : connection.host;
}

export function sshCommandArgs(connection: SshConnection): string[] {
	const args: string[] = [];
	if (connection.port && connection.port !== 22) args.push('-p', String(connection.port));
	const identity = connection.identityFile?.trim();
	if (identity) args.push('-i', identity);
	args.push(sshDestination(connection));
	return args;
}
