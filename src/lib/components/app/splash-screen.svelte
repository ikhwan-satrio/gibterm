<script lang="ts">
	import { onMount } from 'svelte';

	let visible = $state(true);
	let leaving = $state(false);

	onMount(() => {
		let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
		let exitTimer: ReturnType<typeof setTimeout> | undefined;
		let removeTimer: ReturnType<typeof setTimeout> | undefined;
		let dismissed = false;

		const dismiss = () => {
			if (dismissed) return;
			dismissed = true;
			if (fallbackTimer) clearTimeout(fallbackTimer);
			exitTimer = setTimeout(() => {
				leaving = true;
				removeTimer = setTimeout(() => {
					visible = false;
				}, 380);
			}, 650);
		};

		window.addEventListener('gibterm:window-shown', dismiss, { once: true });
		fallbackTimer = setTimeout(dismiss, 1800);

		return () => {
			window.removeEventListener('gibterm:window-shown', dismiss);
			if (fallbackTimer) clearTimeout(fallbackTimer);
			if (exitTimer) clearTimeout(exitTimer);
			if (removeTimer) clearTimeout(removeTimer);
		};
	});
</script>

{#if visible}
	<div
		class="splash-screen {leaving ? 'splash-leaving' : ''}"
		role="status"
		aria-label="Opening Gibterm"
	>
		<img src="/gibterm-logo.png" alt="Gibterm" class="splash-logo" draggable="false" />
		<div class="splash-wordmark">Gibterm</div>
		<div class="splash-loader" aria-hidden="true"><span></span></div>
	</div>
{/if}

<style>
	.splash-screen {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1.15rem;
		background:
			radial-gradient(circle at 50% 42%, rgba(139, 92, 246, 0.18), transparent 34%), var(--gt-bg);
		opacity: 1;
		transition: opacity 360ms ease;
	}

	.splash-leaving {
		opacity: 0;
		pointer-events: none;
	}

	.splash-logo {
		width: clamp(88px, 18vw, 128px);
		height: auto;
		user-select: none;
		filter: drop-shadow(0 0 28px rgba(139, 92, 246, 0.28));
		animation: splash-in 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.splash-wordmark {
		color: var(--gt-fg);
		font-size: 0.85rem;
		font-weight: 600;
		letter-spacing: 0.28em;
		text-transform: uppercase;
		animation: splash-in 520ms 80ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	.splash-loader {
		width: 112px;
		height: 2px;
		overflow: hidden;
		border-radius: 999px;
		background: var(--gt-border);
	}

	.splash-loader span {
		display: block;
		width: 38%;
		height: 100%;
		border-radius: inherit;
		background: #8b5cf6;
		animation: splash-load 1.1s ease-in-out infinite;
	}

	@keyframes splash-in {
		from {
			opacity: 0;
			transform: translateY(6px) scale(0.94);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes splash-load {
		from {
			transform: translateX(-120%);
		}
		to {
			transform: translateX(300%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.splash-screen {
			transition-duration: 1ms;
		}

		.splash-logo,
		.splash-wordmark,
		.splash-loader span {
			animation: none;
		}
	}
</style>
