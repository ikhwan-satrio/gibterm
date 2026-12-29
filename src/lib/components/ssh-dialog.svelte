<script lang="ts">
	import { tick } from 'svelte';
	import { Server, X } from '@lucide/svelte';

	let {
		open = $bindable(false),
		onconnect
	}: {
		open: boolean;
		onconnect: (destination: string, port: number, identity: string) => void;
	} = $props();

	let destination = $state('');
	let port = $state('22');
	let identity = $state('');
	let error = $state('');
	let destinationRef = $state<HTMLInputElement>();

	$effect(() => {
		if (open) {
			destination = '';
			port = '22';
			identity = '';
			error = '';
			tick().then(() => destinationRef?.focus());
		}
	});

	function close() {
		open = false;
	}

	function connect() {
		const target = destination.trim();
		if (!target) {
			error = 'Host is required.';
			return;
		}
		if (/\s/.test(target) || target.startsWith('-')) {
			error = 'Host must be a single user@host value.';
			return;
		}
		const portNumber = Number(port);
		if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
			error = 'Port must be between 1 and 65535.';
			return;
		}
		const identityPath = identity.trim();
		if (/\s/.test(identityPath)) {
			error = 'Identity file path cannot contain spaces.';
			return;
		}
		onconnect(target, portNumber, identityPath);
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
		aria-label="New SSH connection"
		tabindex="-1"
		onkeydown={handleKeydown}
		onclick={(event) => {
			if (event.target === event.currentTarget) close();
		}}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<form
			class="w-full max-w-md overflow-hidden rounded-xl border border-[var(--gt-border-strong)] bg-[var(--gt-panel)] shadow-2xl"
			onsubmit={(e) => {
				e.preventDefault();
				connect();
			}}
		>
			<div class="flex items-start gap-3 p-5 pb-4">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--gt-accent-soft)]"
				>
					<Server size={18} class="text-[var(--gt-accent)]" />
				</div>
				<div class="min-w-0 flex-1">
					<h3 class="text-sm font-semibold text-[var(--gt-fg)]">New SSH Connection</h3>
					<p class="mt-1 text-xs text-[var(--gt-muted)]">
						Open an interactive SSH session in a new terminal tab.
					</p>
				</div>
				<button
					type="button"
					class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--gt-subtle)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					title="Close"
					aria-label="Close SSH dialog"
					onclick={close}
				>
					<X size={14} />
				</button>
			</div>

			<div class="space-y-3 px-5 pb-4">
				<label class="block">
					<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]">
						Host / user@host
					</span>
					<input
						bind:this={destinationRef}
						bind:value={destination}
						type="text"
						placeholder="user@example.com"
						spellcheck="false"
						autocomplete="off"
						class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
					/>
				</label>

				<div class="grid grid-cols-[1fr_1.6fr] gap-3">
					<label class="block">
						<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]">Port</span>
						<input
							bind:value={port}
							type="text"
							inputmode="numeric"
							placeholder="22"
							class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
						/>
					</label>
					<label class="block">
						<span class="mb-1 block text-[10px] font-medium text-[var(--gt-muted)]">
							Identity file <span class="text-[var(--gt-subtle)]">(optional)</span>
						</span>
						<input
							bind:value={identity}
							type="text"
							placeholder="~/.ssh/id_ed25519"
							spellcheck="false"
							autocomplete="off"
							class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors placeholder:text-[var(--gt-subtle)] focus:border-[var(--gt-accent-border)]"
						/>
					</label>
				</div>

				{#if error}
					<p class="text-[11px] text-[var(--gt-danger)]">{error}</p>
				{/if}
			</div>

			<div
				class="flex items-center justify-end gap-2 border-t border-[var(--gt-border)] bg-[var(--gt-sidebar)] px-5 py-3"
			>
				<button
					type="button"
					class="h-8 cursor-pointer rounded-lg px-3 text-xs font-medium text-[var(--gt-muted)] transition-colors hover:bg-[var(--gt-elevated)] hover:text-[var(--gt-fg)]"
					onclick={close}
				>
					Cancel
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
{/if}
