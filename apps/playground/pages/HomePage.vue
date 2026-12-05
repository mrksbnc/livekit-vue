<template>
	<main class="home">
		<section class="home-hero">
			<p class="site-eyebrow">LiveKit components for Vue 3</p>
			<h1 class="site-display">
				<span class="home-line">Realtime video and voice,</span>
				<span class="home-line">built for Vue.</span>
			</h1>
			<p class="site-lead">
				Components, composables, and prefabs for building video conferences, audio rooms, and voice
				agents on LiveKit.
			</p>

			<div class="home-actions">
				<a
					class="site-button site-button-primary"
					:href="href(PAGE.gettingStarted)"
				>
					Get started
				</a>
				<a
					class="site-button"
					:href="href(PAGE.playground)"
				>
					Open the playground
				</a>
				<a
					class="site-button"
					:href="STORYBOOK_URL"
					target="_blank"
					rel="noopener"
				>
					Browse Storybook<span aria-hidden="true">&nbsp;↗</span>
				</a>
			</div>

			<InstallCommand
				class="home-install"
				:packages="LIBRARY_PACKAGES"
			/>
		</section>

		<section
			class="home-index"
			aria-label="What the library includes"
		>
			<article
				v-for="(item, index) in ITEMS"
				:key="item.title"
				class="home-index-item"
			>
				<span class="home-index-number">{{ String(index + 1).padStart(2, '0') }}</span>
				<h2>{{ item.title }}</h2>
				<p>{{ item.description }}</p>
				<a
					:href="item.href"
					:target="item.isExternal ? '_blank' : undefined"
					:rel="item.isExternal ? 'noopener' : undefined"
				>
					{{ item.action }}<span aria-hidden="true">&nbsp;{{ item.isExternal ? '↗' : '→' }}</span>
				</a>
			</article>
		</section>

		<footer class="home-footer">
			<span>Released under the MIT license. Built on LiveKit components-core.</span>
			<a
				:href="REPOSITORY_URL"
				target="_blank"
				rel="noopener"
			>
				Source on GitHub
			</a>
		</footer>
	</main>
</template>

<script setup lang="ts">
	import InstallCommand from '../components/InstallCommand.vue';
	import { href, PAGE } from '../router.ts';
	import { REPOSITORY_URL, STORYBOOK_URL } from '../site.ts';
	import { LIBRARY_PACKAGES } from '../snippets.ts';
	import { DEMO_ID } from '../types.ts';

	interface IndexItem {
		readonly title: string;
		readonly description: string;
		readonly action: string;
		readonly href: string;
		readonly isExternal: boolean;
	}

	const ITEMS: readonly IndexItem[] = [
		{
			title: 'Prefabs',
			description:
				'Add a complete video conference, audio conference, chat, or pre-join screen with one component.',
			action: 'Try the prefabs',
			href: href(PAGE.playground, DEMO_ID.videoConference),
			isExternal: false,
		},
		{
			title: 'Components and composables',
			description:
				'Build your own layout from tiles, tracks, toggles, and typed composables that read the room context.',
			action: 'Browse the components',
			href: STORYBOOK_URL,
			isExternal: true,
		},
		{
			title: 'Agents',
			description:
				'Build voice assistant interfaces with sessions, transcriptions, and audio visualizers.',
			action: 'Try a voice assistant',
			href: href(PAGE.playground, DEMO_ID.voiceAssistant),
			isExternal: false,
		},
	];
</script>

<style scoped>
	.home {
		display: flex;
		flex-direction: column;
		min-height: calc(100dvh - var(--site-header-height));
	}

	.home-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: clamp(5rem, 14vh, 9rem) var(--site-gutter) 5rem;
		text-align: center;
	}

	.home-hero .site-display {
		font-size: clamp(2.25rem, 6.2vw, 4.75rem);
	}

	.home-line {
		display: block;
	}

	.home-hero .site-lead {
		max-width: 34rem;
	}

	.home-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
		margin-top: 2.5rem;
	}

	.home-install {
		width: min(100%, 32rem);
		margin-top: 2rem;
		text-align: start;
	}

	.home-index {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		width: min(100% - 2 * var(--site-gutter), 68rem);
		margin: 0 auto;
		border-top: 1px solid var(--site-line);
	}

	.home-index-item {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 2.5rem 2rem 3rem 0;
	}

	.home-index-number {
		color: var(--site-subtle);
		font-family: var(--site-mono);
		font-size: 0.75rem;
	}

	.home-index-item h2 {
		margin: 0;
		font-family: var(--site-serif);
		font-size: 1.5rem;
		font-weight: 400;
		letter-spacing: -0.01em;
	}

	.home-index-item p {
		flex: 1;
		margin: 0;
		color: var(--site-muted);
		line-height: 1.6;
	}

	.home-index-item a {
		color: var(--site-fg);
		font-size: 0.875rem;
		text-decoration: none;
	}

	.home-index-item a:hover {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.home-footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 1rem;
		width: min(100% - 2 * var(--site-gutter), 68rem);
		margin: auto auto 0;
		padding: 2rem 0;
		border-top: 1px solid var(--site-line);
		color: var(--site-subtle);
		font-size: 0.8125rem;
	}

	.home-footer a {
		color: var(--site-muted);
	}
</style>
