<template>
	<div class="guide">
		<article class="guide-body">
			<header class="guide-header">
				<p class="site-eyebrow">Guide</p>
				<h1 class="site-display site-display-sm">Get started with LiveKit Vue</h1>
				<p class="site-lead">
					This guide shows you how to add LiveKit Vue to a Vue 3 app, join a room with a prebuilt
					video conference, and then replace it with a layout of your own.
				</p>
			</header>

			<section :id="SECTION.before">
				<h2>Before you begin</h2>
				<ul>
					<li>A Vue 3.5 or later app.</li>
					<li>
						A LiveKit server URL. You can use LiveKit Cloud or a server that you host yourself.
					</li>
					<li>
						An access token for each participant. Create tokens on your server with a LiveKit server
						SDK. Don't create them in the browser, because that exposes your API secret.
					</li>
				</ul>
			</section>

			<section :id="SECTION.install">
				<h2><span class="guide-step">1</span>Install the packages</h2>
				<p>
					Install the library and <code>livekit-client</code>. The library lists
					<code>livekit-client</code> and <code>vue</code> as peer dependencies, so your app
					controls their versions.
				</p>
				<CodeBlock
					label="Terminal"
					:lang="CODE_LANGUAGE.SHELL"
					:code="INSTALL_SNIPPET"
				/>
			</section>

			<section :id="SECTION.styles">
				<h2><span class="guide-step">2</span>Add the styles</h2>
				<p>
					The components render elements with <code>lk-</code> class names. Import the stylesheet
					once, in the entry file of your app.
				</p>
				<CodeBlock
					label="src/main.ts"
					:lang="CODE_LANGUAGE.TS"
					:code="STYLES_SNIPPET"
				/>
			</section>

			<section :id="SECTION.join">
				<h2><span class="guide-step">3</span>Join a room</h2>
				<p>
					<code>LiveKitRoom</code> connects to the room when it mounts and disconnects when it
					unmounts. <code>VideoConference</code> renders the participant grid, the focus layout, the
					chat, and the control bar.
				</p>
				<CodeBlock
					label="src/App.vue"
					:lang="CODE_LANGUAGE.VUE"
					:code="JOIN_SNIPPET"
				/>
				<p>
					Replace <code>serverUrl</code> and <code>token</code> with your values, and then start
					your app. The browser asks for access to the camera and the microphone.
				</p>
			</section>

			<section :id="SECTION.layout">
				<h2><span class="guide-step">4</span>Build a custom layout</h2>
				<p>
					Composables read the room from the context that <code>LiveKitRoom</code> provides. Call
					them in a component that renders inside <code>LiveKitRoom</code>.
				</p>
				<CodeBlock
					label="src/Stage.vue"
					:lang="CODE_LANGUAGE.VUE"
					:code="STAGE_SNIPPET"
				/>
				<p>Then render that component in the room:</p>
				<CodeBlock
					label="src/App.vue"
					:lang="CODE_LANGUAGE.VUE"
					:code="STAGE_ROOM_SNIPPET"
				/>
				<p>
					<code>GridLayout</code> renders a <code>ParticipantTile</code> for each track by default.
					To render your own tile, use its default slot, which receives the <code>trackRef</code>.
				</p>
			</section>

			<section :id="SECTION.theme">
				<h2><span class="guide-step">5</span>Change the theme and size</h2>
				<p>
					Set <code>data-lk-theme</code> to <code>dark</code> or <code>light</code> on any ancestor
					element. Every component also accepts a <code>size</code> of <code>sm</code>,
					<code>md</code>, or <code>lg</code>, which its children inherit.
				</p>
				<CodeBlock
					label="src/App.vue"
					:lang="CODE_LANGUAGE.VUE"
					:code="THEME_SNIPPET"
				/>
				<p>To change colors and spacing, override the CSS custom properties:</p>
				<CodeBlock
					label="src/style.css"
					:lang="CODE_LANGUAGE.CSS"
					:code="TOKENS_SNIPPET"
				/>
				<p>
					To style a component from scratch, set <code>unstyled</code>. The component then renders
					without its <code>lk-</code> classes.
				</p>
			</section>

			<section :id="SECTION.background">
				<h2><span class="guide-step">6</span>Blur or replace the background</h2>
				<p>
					Background effects use LiveKit's track processors, an optional package. Install it only if
					you need the effects:
				</p>
				<CodeBlock
					label="Terminal"
					:lang="CODE_LANGUAGE.SHELL"
					:code="BACKGROUND_INSTALL_SNIPPET"
				/>
				<p>
					Put <code>BackgroundEffectSelect</code> in the camera menu. It offers no effect, blur, and
					the images you pass, and keeps the effect when the camera changes. To build your own
					controls, use <code>useBackgroundEffect</code> from the same entry.
				</p>
				<CodeBlock
					label="src/App.vue"
					:lang="CODE_LANGUAGE.VUE"
					:code="BACKGROUND_SNIPPET"
				/>
			</section>

			<section :id="SECTION.next">
				<h2>What's next</h2>
				<ul class="guide-next">
					<li>
						<a :href="href(PAGE.playground)">Playground</a>: join a room with each prefab, a custom
						layout, a voice assistant, and an agent session.
					</li>
					<li>
						<a
							:href="STORYBOOK_URL"
							target="_blank"
							rel="noopener"
							>Storybook</a
						>: see each component in a simulated room, with its props and states.
					</li>
					<li>
						<a
							:href="REPOSITORY_URL"
							target="_blank"
							rel="noopener"
							>Repository</a
						>: read the architecture and the API reference in the <code>docs</code> folder.
					</li>
				</ul>
			</section>
		</article>

		<nav
			class="guide-toc"
			aria-label="On this page"
		>
			<p class="site-eyebrow">On this page</p>
			<ol>
				<li
					v-for="entry in TOC"
					:key="entry.id"
				>
					<a
						:href="href(PAGE.gettingStarted, entry.id)"
						:aria-current="entry.id === section ? 'location' : undefined"
					>
						{{ entry.title }}
					</a>
				</li>
			</ol>
		</nav>
	</div>
</template>

<script setup lang="ts">
	import { onMounted, watch } from 'vue';

	import CodeBlock from '../components/CodeBlock.vue';
	import { CODE_LANGUAGE } from '../highlight';
	import { href, PAGE } from '../router';
	import { REPOSITORY_URL, STORYBOOK_URL } from '../site';
	import {
		BACKGROUND_INSTALL_SNIPPET,
		BACKGROUND_SNIPPET,
		INSTALL_SNIPPET,
		JOIN_SNIPPET,
		STAGE_ROOM_SNIPPET,
		STAGE_SNIPPET,
		STYLES_SNIPPET,
		THEME_SNIPPET,
		TOKENS_SNIPPET,
	} from '../snippets';

	interface TocEntry {
		readonly id: string;
		readonly title: string;
	}

	const props = defineProps<{
		section?: string;
	}>();

	const SECTION = {
		before: 'before-you-begin',
		install: 'install',
		styles: 'styles',
		join: 'join-a-room',
		layout: 'custom-layout',
		theme: 'theme-and-size',
		background: 'background-effects',
		next: 'whats-next',
	} as const;

	const TOC: readonly TocEntry[] = [
		{ id: SECTION.before, title: 'Before you begin' },
		{ id: SECTION.install, title: 'Install the packages' },
		{ id: SECTION.styles, title: 'Add the styles' },
		{ id: SECTION.join, title: 'Join a room' },
		{ id: SECTION.layout, title: 'Build a custom layout' },
		{ id: SECTION.theme, title: 'Change the theme and size' },
		{ id: SECTION.background, title: 'Blur or replace the background' },
		{ id: SECTION.next, title: "What's next" },
	];

	function scrollToSection(id: string | undefined): void {
		if (id === undefined) {
			return;
		}
		document.getElementById(id)?.scrollIntoView({ block: 'start' });
	}

	onMounted(() => {
		scrollToSection(props.section);
	});

	watch(() => props.section, scrollToSection, { flush: 'post' });
</script>

<style scoped>
	.guide {
		display: grid;
		grid-template-columns: minmax(0, 44rem) 13rem;
		justify-content: center;
		gap: 5rem;
		padding: 4.5rem var(--site-gutter) 6rem;
	}

	.guide-header {
		padding-bottom: 2.5rem;
		border-bottom: 1px solid var(--site-line);
	}

	.guide-body section {
		padding-top: 2.75rem;
		scroll-margin-top: calc(var(--site-header-height) + 1rem);
	}

	.guide-body h2 {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		margin: 0 0 1rem;
		font-size: 1.25rem;
		font-weight: 600;
		letter-spacing: -0.01em;
	}

	.guide-step {
		display: inline-grid;
		place-items: center;
		flex: none;
		width: 1.5rem;
		height: 1.5rem;
		border: 1px solid var(--site-line-strong);
		border-radius: 50%;
		color: var(--site-muted);
		font-family: var(--site-mono);
		font-size: 0.75rem;
		font-weight: 400;
		transform: translateY(-0.125rem);
	}

	.guide-body p,
	.guide-body li {
		color: var(--site-muted);
		line-height: 1.7;
	}

	.guide-body p {
		margin: 0 0 1rem;
	}

	.guide-body ul {
		margin: 0;
		padding-inline-start: 1.25rem;
	}

	.guide-body li + li {
		margin-top: 0.5rem;
	}

	.guide-body .code-block {
		margin: 1.25rem 0;
	}

	.guide-body code {
		color: var(--site-fg);
		font-family: var(--site-mono);
		font-size: 0.875em;
	}

	.guide-body pre code {
		font-size: inherit;
	}

	.guide-body a {
		color: var(--site-fg);
		text-underline-offset: 0.25em;
	}

	.guide-toc {
		position: sticky;
		top: calc(var(--site-header-height) + 4.5rem);
		align-self: start;
	}

	.guide-toc ol {
		margin: 0;
		padding: 0;
		border-inline-start: 1px solid var(--site-line);
		list-style: none;
	}

	.guide-toc a {
		display: block;
		margin-inline-start: -1px;
		padding: 0.375rem 0 0.375rem 1rem;
		border-inline-start: 1px solid transparent;
		color: var(--site-muted);
		font-size: 0.8125rem;
		text-decoration: none;
	}

	.guide-toc a:hover,
	.guide-toc a[aria-current='location'] {
		border-inline-start-color: var(--site-fg);
		color: var(--site-fg);
	}

	@media (width < 64rem) {
		.guide {
			grid-template-columns: minmax(0, 44rem);
		}

		.guide-toc {
			display: none;
		}
	}
</style>
