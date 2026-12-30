<script lang="ts">
	import { tick } from 'svelte';
	import { invoke } from '@tauri-apps/api/core';
	import {
		ArrowRight,
		Clock,
		Download,
		Plus,
		Search,
		Server,
		Star,
		Trash2,
		X
	} from '@lucide/svelte';
	import { sshStore } from '$lib/stores/ssh.svelte';
	import {
		sshDestination,
		type RecentConnection,
		type SavedHost,
		type SshConfigHost,
		type SshConnection
	} from '$lib/ssh-config';

	let {
		open = $bindable(false),
		onconnect
	}: {
		open: boolean;
		onconnect: (connection: SshConnection) => void;
	} = $props();

	type Filter = 'all' | 'favorites' | 'recent';
	let filter = $state<Filter>('all');
	let query = $state('');
	let editingId = $state<string | null>(null);
	let nameInput = $state('');
	let hostInput = $state('');
	let userInput = $state('');
	let portInput = $state('22');
	let identityInput = $state('');
	let error = $state('');
	let feedback = $state('');
	let importError = $state('');
	let importing = $state(false);
	let hostRef = $state<HTMLInputElement>();

	function matchesQuery(connection: SshConnection): boolean {
		const needle = query.trim().toLowerCase();
		if (!needle) return true;
		return [connection.name, connection.host, connection.user, String(connection.port)]
			.filter(Boolean)
			.some((value) => String(value).toLowerCase().includes(needle));
	}

	const filteredSaved = $derived(
		sshStore.saved
			.filter((item) => (filter === 'favorites' ? item.favorite : true))
			.filter(matchesQuery)
			.slice()
			.sort(
				(a, b) =>
					Number(b.favorite) - Number(a.favorite) ||
					(a.name ?? a.host).localeCompare(b.name ?? b.host)
			)
	);
	const filteredRecent = $derived(sshStore.recent.filter(matchesQuery));

	$effect(() => {
		if (!open) return;
		void sshStore.init();
		filter = 'all';
		query = '';
		importError = '';
		importing = false;
		resetForm();
		tick().then(() => hostRef?.focus());
	});

	function resetForm() {
		editingId = null;
		nameInput = '';
		hostInput = '';
		userInput = '';
		portInput = '22';
		identityInput = '';
		error = '';
		feedback = '';
	}

	function focusForm() {
		tick().then(() => hostRef?.focus());
	}

	function selectSaved(item: SavedHost) {
		editingId = item.id;
		nameInput = item.name ?? '';
		hostInput = item.host;
		userInput = item.user ?? '';
		portInput = String(item.port);
		identityInput = item.identityFile ?? '';
		error = '';
		feedback = '';
		focusForm();
	}

	function selectRecent(item: RecentConnection) {
		resetForm();
		nameInput = item.name ?? '';
		hostInput = item.host;
		userInput = item.user ?? '';
		portInput = String(item.port);
		identityInput = item.identityFile ?? '';
		focusForm();
	}

	function connectionFromRecent(item: RecentConnection): SshConnection {
		return {
			name: item.name,
			host: item.host,
			user: item.user,
			port: item.port,
			identityFile: item.identityFile
		};
	}

	function parsedConnection(): SshConnection | null {
		error = '';
		feedback = '';
		let host = hostInput.trim();
		let user = userInput.trim();
		if (!host) {
			error = 'Host is required.';
			return null;
		}
		if (!user && host.includes('@')) {
			const at = host.lastIndexOf('@');
			user = host.slice(0, at).trim();
			host = host.slice(at + 1).trim();
		}
		if (!host || /\s/.test(host) || host.startsWith('-') || host.includes('@')) {
			error = 'Host must be a single hostname or IP address.';
			return null;
		}
		if (user && (/\s/.test(user) || user.startsWith('-') || user.includes('@'))) {
			error = 'User must be a single username.';
			return null;
		}
		const portText = portInput.trim() || '22';
		const portNumber = Number(portText);
		if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
			error = 'Port must be between 1 and 65535.';
			return null;
		}
		const identityPath = identityInput.trim();
		if (/\s/.test(identityPath)) {
			error = 'Identity file path cannot contain spaces.';
			return null;
		}
		return {
			name: nameInput.trim() || undefined,
			host,
			user: user || undefined,
			port: portNumber,
			identityFile: identityPath || undefined
		};
	}

	function connectForm() {
		const connection = parsedConnection();
		if (!connection) return;
		if (editingId) sshStore.markUsed(editingId);
		sshStore.recordRecent(connection);
		onconnect(connection);
		open = false;
	}

	function connectRecent(item: RecentConnection) {
		const connection = connectionFromRecent(item);
		sshStore.recordRecent(connection);
		onconnect(connection);
		open = false;
	}

	function saveForm() {
		const connection = parsedConnection();
		if (!connection) return;
		const saved = sshStore.upsertHost({ ...connection, id: editingId ?? undefined });
		editingId = saved.id;
		feedback = 'Saved';
		focusForm();
	}

	function deleteEditing() {
		if (!editingId) return;
		sshStore.deleteHost(editingId);
		resetForm();
		feedback = 'Deleted';
	}

	async function importSshConfig() {
		importError = '';
		feedback = '';
		importing = true;
		try {
			const hosts = await invoke<SshConfigHost[]>('ssh_config_list');
			const count = sshStore.importHosts(hosts ?? []);
			feedback =
				count > 0
					? `Imported ${count} ${count === 1 ? 'host' : 'hosts'} from ~/.ssh/config.`
					: 'No new hosts found in ~/.ssh/config.';
			filter = 'all';
		} catch (err) {
			importError = String(err);
		} finally {
			importing = false;
		}
	}

	function close() {
		open = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 px-4 backdrop-blur-[2px]"
		role="dialog"
		aria-modal="true"
		aria-label="SSH connections"
		tabindex="-1"
		onkeydown={handleKeydown}
		onclick={(event) => {
			if (event.target === event.currentTarget) close();
		}}
	>
		<div
			class="flex h-[min(640px,88vh)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] shadow-2xl"
		>
			<div class="flex items-start gap-3 border-b border-[var(--gt-border)] px-5 py-4">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--gt-accent-soft)]"
				>
					<Server size={18} class="text-[var(--gt-accent)]" />
				</div>
				<div class="min-w-0 flex-1">
					<h2 class="text-sm font-semibold text-[var(--gt-fg)]">SSH Connections</h2>
					<p class="mt-1 text-xs text-[var(--gt-muted)]">
						Connect to saved hosts, recent sessions, or import from ~/.ssh/config.
					</p>
				</div>
				<button
					type="button"
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close"
					aria-label="Close SSH manager"
					onclick={close}
				>
					<X size={14} />
				</button>
			</div>

			{#if sshStore.loaded}
				<div class="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[260px_minmax(0,1fr)]">
					<aside
						class="flex min-h-0 flex-col border-b border-[var(--gt-border)] bg-[var(--gt-sidebar)] sm:border-r sm:border-b-0"
					>
						<div class="space-y-2.5 p-3">
							<div class="relative">
								<Search
									size={13}
									class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--gt-subtle)]"
								/>
								<input
									bind:value={query}
									type="search"
									placeholder="Search hosts…"
									spellcheck="false"
									autocomplete="off"
									class="h-8 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] pr-2.5 pl-8 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
								/>
							</div>
							<div class="grid grid-cols-2 gap-1.5">
								<button
									type="button"
									class="flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--gt-border)] bg-[var(--gt-panel)] px-2 text-[11px] font-medium text-[var(--gt-muted)] transition-colors hover:border-[var(--gt-border-strong)] hover:text-[var(--gt-fg)]"
									disabled={importing}
									onclick={importSshConfig}
								>
									<Download size={12} />
									{importing ? 'Importing…' : 'Import config'}
								</button>
								<button
									type="button"
									class="flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--gt-border)] bg-[var(--gt-panel)] px-2 text-[11px] font-medium text-[var(--gt-muted)] transition-colors hover:border-[var(--gt-border-strong)] hover:text-[var(--gt-fg)]"
									onclick={() => {
										resetForm();
										focusForm();
									}}
								>
									<Plus size={12} />
									New
								</button>
							</div>
						</div>

						<div class="flex gap-1 border-y border-[var(--gt-border)] px-3 py-1.5">
							{#each [['all', 'All'], ['favorites', 'Favorites'], ['recent', 'Recent']] as const as [value, label] (value)}
								<button
									type="button"
									class="flex-1 cursor-pointer rounded-md px-2 py-1 text-[10px] font-medium transition-colors {filter ===
									value
										? 'bg-[var(--gt-accent-soft)] text-[var(--gt-accent)]'
										: 'text-[var(--gt-muted)] hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]'}"
									onclick={() => (filter = value)}
								>
									{label}
								</button>
							{/each}
						</div>

						<div class="min-h-0 flex-1 overflow-y-auto p-2">
							{#if filter === 'recent'}
								{#if filteredRecent.length === 0}
									<div class="flex flex-col items-center gap-2 px-3 py-8 text-center">
										<Clock size={18} class="text-[var(--gt-subtle)]" />
										<p class="text-[11px] text-[var(--gt-muted)]">
											{query ? 'No matching recent sessions.' : 'No recent connections yet.'}
										</p>
									</div>
								{:else}
									<div class="space-y-1">
										{#each filteredRecent as item (item.key)}
											<div
												class="group flex items-center gap-1 rounded-lg border border-transparent px-1 transition-colors hover:bg-[var(--gt-elevated)]"
											>
												<button
													type="button"
													class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-1.5 py-2 text-left"
													onclick={() => selectRecent(item)}
												>
													<Clock size={13} class="shrink-0 text-[var(--gt-subtle)]" />
													<span class="min-w-0 flex-1">
														<span class="block truncate text-xs text-[var(--gt-fg)]">
															{item.name || sshDestination(item)}
														</span>
														<span class="mt-0.5 block truncate text-[10px] text-[var(--gt-muted)]">
															{item.user ? `${item.user}@${item.host}` : item.host}:{item.port}
														</span>
													</span>
												</button>
												<button
													type="button"
													class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-accent)] opacity-0 transition-all group-hover:opacity-100 hover:bg-[var(--gt-accent-soft)] focus-visible:opacity-100"
													title="Connect"
													aria-label="Connect to {item.host}"
													onclick={() => connectRecent(item)}
												>
													<ArrowRight size={13} />
												</button>
											</div>
										{/each}
									</div>
								{/if}
							{:else if filteredSaved.length === 0}
								<div class="flex flex-col items-center gap-2 px-3 py-8 text-center">
									<Server size={18} class="text-[var(--gt-subtle)]" />
									<p class="text-[11px] text-[var(--gt-muted)]">
										{query
											? 'No matching hosts.'
											: filter === 'favorites'
												? 'No favorite hosts yet.'
												: 'No saved hosts yet.'}
									</p>
								</div>
							{:else}
								<div class="space-y-1">
									{#each filteredSaved as item (item.id)}
										<div
											class="group flex items-center gap-1 rounded-lg border px-1 transition-colors {editingId ===
											item.id
												? 'border-[var(--gt-accent-border)] bg-[var(--gt-accent-soft)]'
												: 'border-transparent hover:bg-[var(--gt-elevated)]'}"
										>
											<button
												type="button"
												class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-1.5 py-2 text-left"
												onclick={() => selectSaved(item)}
											>
												<Server
													size={13}
													class="shrink-0 {editingId === item.id
														? 'text-[var(--gt-accent)]'
														: 'text-[var(--gt-subtle)]'}"
												/>
												<span class="min-w-0 flex-1">
													<span class="block truncate text-xs text-[var(--gt-fg)]">
														{item.name || sshDestination(item)}
													</span>
													<span class="mt-0.5 block truncate text-[10px] text-[var(--gt-muted)]">
														{item.user ? `${item.user}@${item.host}` : item.host}:{item.port}
													</span>
												</span>
											</button>
											<button
												type="button"
												class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--gt-elevated)] {item.favorite
													? 'text-[var(--gt-accent)]'
													: 'text-[var(--gt-subtle)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}"
												title={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
												aria-label={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
												aria-pressed={item.favorite}
												onclick={() => sshStore.toggleFavorite(item.id)}
											>
												<Star size={12} fill={item.favorite ? 'currentColor' : 'none'} />
											</button>
										</div>
									{/each}
								</div>
							{/if}
						</div>

						{#if importError}
							<p
								class="border-t border-[var(--gt-border)] px-3 py-2 text-[10px] text-[var(--gt-danger)]"
							>
								{importError}
							</p>
						{/if}
					</aside>

					<form
						class="flex min-h-0 min-w-0 flex-col"
						onsubmit={(event) => {
							event.preventDefault();
							connectForm();
						}}
					>
						<div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
							<div class="flex items-center justify-between gap-2">
								<h3 class="text-xs font-semibold text-[var(--gt-fg)]">
									{editingId ? 'Edit connection' : 'New connection'}
								</h3>
								{#if feedback}
									<span class="text-[10px] text-[var(--gt-accent)]">{feedback}</span>
								{/if}
							</div>

							<div class="space-y-3">
								<label class="block">
									<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]">
										Name <span class="text-[var(--gt-subtle)]">(optional)</span>
									</span>
									<input
										bind:value={nameInput}
										type="text"
										placeholder="Production"
										spellcheck="false"
										autocomplete="off"
										class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
									/>
								</label>

								<label class="block">
									<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]">
										Host or user@host
									</span>
									<input
										bind:this={hostRef}
										bind:value={hostInput}
										type="text"
										placeholder="user@example.com"
										spellcheck="false"
										autocomplete="off"
										class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
									/>
								</label>

								<div class="grid grid-cols-[1fr_110px] gap-3">
									<label class="block">
										<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]">
											User <span class="text-[var(--gt-subtle)]">(optional)</span>
										</span>
										<input
											bind:value={userInput}
											type="text"
											placeholder="root"
											spellcheck="false"
											autocomplete="off"
											class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
										/>
									</label>
									<label class="block">
										<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]"
											>Port</span
										>
										<input
											bind:value={portInput}
											type="text"
											inputmode="numeric"
											placeholder="22"
											class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
										/>
									</label>
								</div>

								<label class="block">
									<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]">
										Identity file <span class="text-[var(--gt-subtle)]">(optional)</span>
									</span>
									<input
										bind:value={identityInput}
										type="text"
										placeholder="~/.ssh/id_ed25519"
										spellcheck="false"
										autocomplete="off"
										class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
									/>
								</label>
							</div>

							{#if error}
								<p
									class="rounded-lg border border-[var(--gt-danger-soft)] bg-[var(--gt-danger-soft)] px-3 py-2 text-[11px] text-[var(--gt-danger)]"
								>
									{error}
								</p>
							{/if}
						</div>

						<div
							class="flex items-center gap-2 border-t border-[var(--gt-border)] bg-[var(--gt-sidebar)] px-5 py-3"
						>
							{#if editingId}
								<button
									type="button"
									class="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--gt-danger)] transition-colors hover:bg-[var(--gt-danger-soft)]"
									onclick={deleteEditing}
								>
									<Trash2 size={12} />
									Delete
								</button>
							{/if}
							<span class="flex-1"></span>
							<button
								type="button"
								class="h-8 cursor-pointer rounded-lg px-3 text-xs font-medium text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
								onclick={close}
							>
								Cancel
							</button>
							<button
								type="button"
								class="h-8 cursor-pointer rounded-lg border border-[var(--gt-border)] px-3 text-xs font-medium text-[var(--gt-fg)] transition-colors hover:border-[var(--gt-border-strong)] hover:bg-[var(--gt-elevated)]"
								onclick={saveForm}
							>
								{editingId ? 'Save changes' : 'Save host'}
							</button>
							<button
								type="submit"
								class="h-8 cursor-pointer rounded-lg bg-[var(--gt-accent)] px-3 text-xs font-medium text-[var(--gt-accent-fg)] transition-colors hover:opacity-90"
							>
								Connect
							</button>
						</div>
					</form>
				</div>
			{:else}
				<div class="flex flex-1 items-center justify-center text-xs text-[var(--gt-muted)]">
					Loading saved connections…
				</div>
			{/if}
		</div>
	</div>
{/if}
