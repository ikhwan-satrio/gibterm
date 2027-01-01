<script lang="ts">
	import { settingsStore } from '$lib/stores/settings.svelte';

	const settings = $derived(settingsStore.settings);
</script>

<section class="space-y-3">
	<div>
		<h2 class="text-xs font-semibold tracking-[0.14em] uppercase">Transparency &amp; cursor</h2>
		<p class="mt-1 text-[11px] text-[var(--gt-muted)]">
			Tune how the terminal blends with the window backdrop.
		</p>
	</div>

	<div class="space-y-4 rounded-xl border border-[var(--gt-border)] bg-[var(--gt-panel)] p-4">
		<div class="space-y-2">
			<div class="flex items-center justify-between">
				<label for="opacity" class="text-[11px] font-medium text-[var(--gt-muted)]">
					Terminal opacity
				</label>
				<span
					class="rounded-md bg-[var(--gt-elevated)] px-2 py-0.5 text-[10px] text-[var(--gt-fg)]"
				>
					{Math.round(settings.opacity * 100)}%
				</span>
			</div>
			<input
				id="opacity"
				type="range"
				min="0.2"
				max="1"
				step="0.05"
				value={settings.opacity}
				oninput={(e) => settingsStore.update({ opacity: Number(e.currentTarget.value) })}
				class="w-full cursor-pointer"
			/>
			<p class="text-[10px] text-[var(--gt-subtle)]">
				Lower values make the terminal background more transparent.
			</p>
		</div>

		<div class="flex items-center justify-between gap-4">
			<div>
				<p class="text-[11px] font-medium text-[var(--gt-muted)]">Cursor blinking</p>
				<p class="text-[10px] text-[var(--gt-subtle)]">Blink the terminal cursor.</p>
			</div>
			<button
				role="switch"
				aria-label="Cursor blinking"
				aria-checked={settings.cursorBlink}
				class="relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors {settings.cursorBlink
					? 'bg-[var(--gt-accent)]'
					: 'bg-[var(--gt-border-strong)]'}"
				onclick={() => settingsStore.update({ cursorBlink: !settings.cursorBlink })}
			>
				<span
					class="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform {settings.cursorBlink
						? 'translate-x-[18px]'
						: 'translate-x-0.5'}"
				></span>
			</button>
		</div>

		<div class="space-y-1.5">
			<label for="scrollback" class="text-[11px] font-medium text-[var(--gt-muted)]">
				Scrollback lines
			</label>
			<input
				id="scrollback"
				type="number"
				min="500"
				max="200000"
				step="500"
				value={settings.scrollback}
				oninput={(e) => settingsStore.update({ scrollback: Number(e.currentTarget.value) })}
				class="h-9 w-full rounded-lg border border-[var(--gt-border)] bg-[var(--gt-bg)] px-3 text-xs text-[var(--gt-fg)] outline-none transition-colors focus:border-[var(--gt-accent-border)]"
			/>
		</div>
	</div>
</section>
