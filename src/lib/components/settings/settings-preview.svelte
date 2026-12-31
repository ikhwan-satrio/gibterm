<script lang="ts">
	import { getTheme, withAlpha } from '$lib/themes';
	import { settingsStore } from '$lib/stores/settings.svelte';

	const settings = $derived(settingsStore.settings);
	const theme = $derived(getTheme(settings.themeId));
	const terminalBg = $derived(
		withAlpha(String(theme.terminal.background ?? theme.ui.bg), settings.opacity)
	);
</script>

<aside class="hidden w-72 shrink-0 xl:block">
	<div class="sticky top-0 space-y-3">
		<p class="text-[10px] font-semibold tracking-[0.14em] text-[var(--gt-muted)] uppercase">
			Live preview
		</p>
		<div
			class="overflow-hidden rounded-xl border border-[var(--gt-border)] shadow-2xl"
			style="background: radial-gradient(circle at 15% 0%, {withAlpha(
				theme.ui.accent,
				0.22
			)}, transparent 55%), {theme.ui.bg}"
		>
			<div
				class="flex items-center gap-1.5 border-b border-[var(--gt-border)] bg-[var(--gt-panel)] px-3 py-2"
			>
				<span class="h-2 w-2 rounded-full" style="background: {theme.ui.danger}"></span>
				<span class="h-2 w-2 rounded-full" style="background: {theme.terminal.yellow}"></span>
				<span class="h-2 w-2 rounded-full" style="background: {theme.terminal.green}"></span>
				<span class="ml-2 text-[10px] text-[var(--gt-muted)]">preview — zsh</span>
			</div>
			<div
				class="space-y-1 p-3"
				style="background: {terminalBg}; font-family: {settings.fontFamily}; font-size: {Math.min(
					settings.fontSize,
					16
				)}px; line-height: {settings.lineHeight}"
			>
				<p style="color: {theme.terminal.green}">➜ ~/projects</p>
				<p style="color: {theme.terminal.foreground}">❯ git status</p>
				<p style="color: {theme.terminal.yellow}">On branch main</p>
				<p style="color: {theme.terminal.green}">modified: src/app.ts</p>
				<p style="color: {theme.terminal.blue}">new file: settings.json</p>
				<p style="color: {theme.terminal.foreground}">
					❯ <span style="color: {theme.terminal.cyan}">echo</span> "hello gibterm"
				</p>
				<p style="color: {theme.terminal.magenta}">hello gibterm</p>
				<p style="color: {theme.terminal.foreground}">
					❯ <span style="background: {theme.ui.accent}; color: {theme.ui.accentFg}"> </span>
				</p>
			</div>
		</div>
		<p class="text-[10px] leading-relaxed text-[var(--gt-subtle)]">
			Settings are saved automatically to the app store and applied to open terminals.
		</p>
	</div>
</aside>
