<template>
	<header class="site-header">
		<a
			class="site-wordmark"
			:href="href(PAGE.home)"
		>
			<svg
				class="site-mark"
				aria-hidden="true"
				focusable="false"
				viewBox="0 0 96 96"
				fill="currentColor"
			>
				<path d="M6 30h23l19 30 19-30h23L56 90H40z M48 4l13 13-13 13-13-13z" />
			</svg>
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
		</nav>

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
	</header>
</template>

<script setup lang="ts">
	import { useColorMode } from '@vueuse/core';
	import { computed } from 'vue';

	import { href, PAGE, type Page } from '../router.ts';
	import { REPOSITORY_URL, STORYBOOK_URL } from '../site.ts';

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
		gap: 1.75rem;
		height: var(--site-header-height);
		padding: 0 var(--site-gutter);
		border-bottom: 1px solid var(--site-line);
		background: color-mix(in srgb, var(--site-bg) 85%, transparent);
		backdrop-filter: blur(12px);
	}

	.site-wordmark {
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		margin-inline-end: auto;
		color: var(--site-fg);
		font-weight: 600;
		letter-spacing: -0.01em;
		white-space: nowrap;
		text-decoration: none;
	}

	.site-mark {
		flex: none;
		inline-size: 1.125rem;
		block-size: 1.125rem;
	}

	.site-nav {
		display: flex;
		align-items: center;
		gap: 1.75rem;
		font-size: 0.875rem;
	}

	.site-nav a {
		padding-block: 0.625rem;
		color: var(--site-muted);
		white-space: nowrap;
		text-decoration: none;
		transition: color var(--site-transition);
	}

	.site-nav a:hover,
	.site-nav a[aria-current='page'] {
		color: var(--site-fg);
	}

	.site-theme-toggle {
		display: grid;
		flex: none;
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

	@media (width < 48rem) {
		.site-header {
			gap: 1.25rem;
		}

		.site-nav {
			gap: 1.25rem;
			min-width: 0;
			overflow-x: auto;
			scrollbar-width: none;
		}
	}

	@media (width < 48rem) and (orientation: portrait) {
		.site-header {
			flex-wrap: wrap;
			row-gap: 0;
			align-content: center;
		}

		.site-nav {
			order: 1;
			width: 100%;
		}
	}
</style>
