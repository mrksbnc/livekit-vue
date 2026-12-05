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
				<InstallCommand :packages="LIBRARY_PACKAGES" />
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
				<p>
					<code>audio</code> and <code>video</code> set whether the microphone and the camera start
					on. <code>LiveKitRoom</code> remembers the last state the participant chose in local
					storage: a camera turned off in one session stays off in the next, even when the browser
					already has permission. A device that the props leave off always stays off. Set
					<code>:persist-user-choices="false"</code> to start from the props every time.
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
				<p>
					To change colors and spacing, override the CSS custom properties. The
					<a :href="href(PAGE.cssVariables)">CSS variables</a> page lists all of them.
				</p>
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
				<InstallCommand :packages="BACKGROUND_PACKAGES" />
				<p>
					Put <code>BackgroundEffectSelect</code> in the camera menu. Its blur group offers no
					effect, a slight blur and a strong blur. Its backgrounds group offers the images you pass
					and an upload for the user's own image. It keeps the effect when the camera changes. Set
					<code>allow-upload</code> to <code>false</code> to hide the upload. To build your own
					controls, use <code>useBackgroundEffect</code> from the same entry.
				</p>
				<CodeBlock
					label="src/App.vue"
					:lang="CODE_LANGUAGE.VUE"
					:code="BACKGROUND_SNIPPET"
				/>
				<p>
					<code>PreJoin</code> has the same <code>camera-menu</code> slot. Bind one
					<code>effect</code> ref to the select in <code>PreJoin</code> and to the one in
					<code>VideoConference</code>, and the effect chosen before joining stays on in the room.
				</p>
			</section>

			<section :id="SECTION.avatar">
				<h2><span class="guide-step">7</span>Show an avatar</h2>
				<p>
					A tile without video shows the participant's picture. <code>ParticipantAvatar</code> reads
					the URL from the <code>avatar</code>, <code>avatarUrl</code>, <code>avatar_url</code> or
					<code>picture</code> attribute, and then from the same keys in JSON metadata. Without a
					picture, or when it fails to load, it shows the initials of the name on a color of its
					own.
				</p>
				<p>
					Set the attribute in the access token. A participant who may update their own metadata, as
					the raised hand needs, can change the attribute too. The avatar then loads only a
					<code>data:</code> picture, so that nobody can point it at a host of their own. To load
					pictures from a host that you trust, give a check:
				</p>
				<CodeBlock
					label="src/components/CallRoom.vue"
					:lang="CODE_LANGUAGE.VUE"
					:code="AVATAR_SNIPPET"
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
						<a :href="href(PAGE.cssVariables)">CSS variables</a>: every variable you can override,
						with its default.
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
	import InstallCommand from '../components/InstallCommand.vue';
	import { CODE_LANGUAGE } from '../highlight.ts';
	import { href, PAGE } from '../router.ts';
	import { REPOSITORY_URL, STORYBOOK_URL } from '../site.ts';
	import {
		AVATAR_SNIPPET,
		BACKGROUND_PACKAGES,
		BACKGROUND_SNIPPET,
		LIBRARY_PACKAGES,
		JOIN_SNIPPET,
		STAGE_ROOM_SNIPPET,
		STAGE_SNIPPET,
		STYLES_SNIPPET,
		THEME_SNIPPET,
		TOKENS_SNIPPET,
	} from '../snippets.ts';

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
		avatar: 'avatar',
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
		{ id: SECTION.avatar, title: 'Show an avatar' },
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
