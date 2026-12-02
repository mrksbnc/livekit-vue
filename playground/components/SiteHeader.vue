<template>
	<header class="site-header">
		<a
			class="site-wordmark"
			:href="href(PAGE.home)"
		>
			LiveKit Vue
		</a>

		<nav
			class="site-nav"
			aria-label="Site"
		>
			<a
				:href="href(PAGE.gettingStarted)"
				:aria-current="page === PAGE.gettingStarted ? 'page' : undefined"
			>
				Get started
			</a>
			<a
				:href="href(PAGE.cssVariables)"
				:aria-current="page === PAGE.cssVariables ? 'page' : undefined"
			>
				CSS variables
			</a>
			<a
				:href="href(PAGE.playground)"
				:aria-current="page === PAGE.playground ? 'page' : undefined"
			>
				Playground
			</a>
			<a
				:href="STORYBOOK_URL"
				target="_blank"
				rel="noopener"
			>
				Storybook<span aria-hidden="true">&nbsp;↗</span>
			</a>
			<a
				:href="REPOSITORY_URL"
				target="_blank"
				rel="noopener"
			>
				GitHub<span aria-hidden="true">&nbsp;↗</span>
			</a>
			<button
				type="button"
				class="site-theme-toggle"
				:aria-label="isDark ? 'Use the light theme' : 'Use the dark theme'"
				@click="toggleTheme"
			>
				<svg
					viewBox="0 0 16 16"
					width="16"
					height="16"
					aria-hidden="true"
				>
					<circle
						cx="8"
						cy="8"
						r="6.25"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
					/>
					<path
						d="M8 1.75a6.25 6.25 0 0 1 0 12.5Z"
						fill="currentColor"
					/>
				</svg>
			</button>
		</nav>
	</header>
</template>

<script setup lang="ts">
	import { useColorMode } from '@vueuse/core';
	import { computed } from 'vue';

	import { href, PAGE, type Page } from '../router';
	import { REPOSITORY_URL, STORYBOOK_URL } from '../site';

	defineProps<{
		page: Page;
	}>();

	const mode = useColorMode({
		attribute: 'data-lk-theme',
		storageKey: 'lk-site-theme',
		initialValue: 'dark',
	});

	const isDark = computed<boolean>(() => {
		return mode.value === 'dark';
	});

	function toggleTheme(): void {
		mode.value = isDark.value ? 'light' : 'dark';
	}
</script>

<style scoped>
	.site-header {
		position: sticky;
		top: 0;
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 2rem;
		height: var(--site-header-height);
		padding: 0 var(--site-gutter);
		border-bottom: 1px solid var(--site-line);
		background: color-mix(in srgb, var(--site-bg) 85%, transparent);
		backdrop-filter: blur(12px);
	}

	.site-wordmark {
		color: var(--site-fg);
		font-weight: 600;
		letter-spacing: -0.01em;
		text-decoration: none;
	}

	.site-nav {
		display: flex;
		align-items: center;
		gap: 1.75rem;
		font-size: 0.875rem;
	}

	.site-nav a {
		color: var(--site-muted);
		text-decoration: none;
		transition: color var(--site-transition);
	}

	.site-nav a:hover,
	.site-nav a[aria-current='page'] {
		color: var(--site-fg);
	}

	.site-theme-toggle {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 1px solid var(--site-line);
		border-radius: 50%;
		background: transparent;
		color: var(--site-muted);
		cursor: pointer;
	}

	.site-theme-toggle:hover {
		color: var(--site-fg);
	}

	@media (width < 40rem) {
		.site-nav {
			gap: 1rem;
		}

		.site-nav a[target='_blank'] {
			display: none;
		}
	}
</style>
