<template>
	<div class="playground">
		<nav
			class="playground-rail"
			aria-label="Demos"
		>
			<p class="site-eyebrow">Demos</p>
			<ol>
				<li
					v-for="(demo, index) in DEMOS"
					:key="demo.id"
				>
					<a
						:href="href(PAGE.playground, demo.id)"
						:aria-current="demo.id === activeDemo.id ? 'page' : undefined"
					>
						<span class="playground-rail-number">{{ number(index) }}</span>
						{{ demo.title }}
					</a>
				</li>
			</ol>
		</nav>

		<main class="playground-stage">
			<component
				:is="activeDemo.component"
				v-if="isJoined"
				:key="joinCount"
				:server-url="serverUrl"
				:token="token"
				@leave="leave"
				@error="onError"
			/>

			<section
				v-else
				class="playground-setup"
			>
				<p class="site-eyebrow">Demo {{ number(activeIndex) }}</p>
				<h1 class="site-display site-display-sm">{{ activeDemo.title }}</h1>
				<p class="site-lead">{{ activeDemo.description }}</p>

				<form
					class="playground-form"
					@submit.prevent="join"
				>
					<label class="playground-field">
						<span>Server URL</span>
						<input
							v-model.trim="serverUrl"
							type="url"
							placeholder="wss://your-project.livekit.cloud"
							autocomplete="off"
							required
						/>
					</label>
					<label class="playground-field">
						<span>Access token</span>
						<textarea
							v-model.trim="token"
							rows="3"
							spellcheck="false"
							required
						/>
					</label>
					<button
						type="submit"
						class="site-button site-button-primary"
						:disabled="!isComplete"
					>
						Join the room
					</button>
				</form>

				<p
					v-if="lastError !== undefined"
					class="playground-error"
					role="alert"
				>
					{{ lastError }}
				</p>
				<p class="playground-hint">
					To fill in these fields when the playground starts, set
					<code>VITE_LIVEKIT_URL</code> and <code>VITE_LIVEKIT_TOKEN</code> in a
					<code>.env.local</code> file at the root of the repository.
				</p>
			</section>
		</main>
	</div>
</template>

<script setup lang="ts">
	import { computed, ref, watch } from 'vue';

	import { usePlaygroundConnection } from '../connection';
	import { DEMOS, findDemo } from '../demos';
	import { href, PAGE } from '../router';
	import type { Demo } from '../types';

	const props = defineProps<{
		demoId?: string;
	}>();

	const { serverUrl, token, isComplete } = usePlaygroundConnection();

	const isJoined = ref<boolean>(false);
	const joinCount = ref<number>(0);
	const lastError = ref<string | undefined>();

	const activeDemo = computed<Demo>(() => {
		return findDemo(props.demoId);
	});

	const activeIndex = computed<number>(() => {
		return DEMOS.indexOf(activeDemo.value);
	});

	watch(activeDemo, () => {
		lastError.value = undefined;
		isJoined.value = false;
	});

	function number(index: number): string {
		return String(index + 1).padStart(2, '0');
	}

	function join(): void {
		lastError.value = undefined;
		joinCount.value += 1;
		isJoined.value = true;
	}

	function leave(): void {
		isJoined.value = false;
	}

	function onError(error: Error): void {
		lastError.value = error.message;
		isJoined.value = false;
	}
</script>

<style scoped>
	.playground {
		display: grid;
		grid-template-columns: 15rem 1fr;
		height: calc(100dvh - var(--site-header-height));
	}

	.playground-rail {
		padding: 2rem 1.25rem;
		overflow-y: auto;
		border-inline-end: 1px solid var(--site-line);
	}

	.playground-rail ol {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.playground-rail a {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--site-radius);
		color: var(--site-muted);
		font-size: 0.875rem;
		text-decoration: none;
		transition:
			color var(--site-transition),
			background-color var(--site-transition);
	}

	.playground-rail a:hover {
		color: var(--site-fg);
	}

	.playground-rail a[aria-current='page'] {
		background: var(--site-surface);
		color: var(--site-fg);
	}

	.playground-rail-number {
		color: var(--site-subtle);
		font-family: var(--site-mono);
		font-size: 0.6875rem;
	}

	.playground-stage {
		position: relative;
		min-width: 0;
		min-height: 0;
		overflow-y: auto;
	}

	.playground-setup {
		width: min(100% - 2 * var(--site-gutter), 32rem);
		margin: 0 auto;
		padding: clamp(3rem, 10vh, 6rem) 0 4rem;
	}

	.playground-form {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		margin-top: 2.5rem;
		padding-top: 2rem;
		border-top: 1px solid var(--site-line);
	}

	.playground-form .site-button {
		align-self: flex-start;
	}

	.playground-field {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		color: var(--site-muted);
		font-size: 0.8125rem;
	}

	.playground-field input,
	.playground-field textarea {
		padding: 0.625rem 0.75rem;
		border: 1px solid var(--site-line-strong);
		border-radius: var(--site-radius);
		background: transparent;
		color: var(--site-fg);
		font: inherit;
		font-size: 0.875rem;
	}

	.playground-field textarea {
		resize: vertical;
		font-family: var(--site-mono);
		font-size: 0.75rem;
		line-height: 1.6;
	}

	.playground-field input:focus-visible,
	.playground-field textarea:focus-visible {
		border-color: var(--site-fg);
		outline: none;
	}

	.playground-error {
		margin: 1.5rem 0 0;
		color: var(--lk-danger-bg);
		font-size: 0.875rem;
	}

	.playground-hint {
		margin: 2rem 0 0;
		color: var(--site-subtle);
		font-size: 0.8125rem;
		line-height: 1.6;
	}

	.playground-hint code {
		color: var(--site-muted);
		font-family: var(--site-mono);
	}

	@media (width < 48rem) {
		.playground {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}

		.playground-rail {
			padding: 1rem var(--site-gutter);
			border-inline-end: 0;
			border-bottom: 1px solid var(--site-line);
		}

		.playground-rail .site-eyebrow {
			display: none;
		}

		.playground-rail ol {
			flex-direction: row;
			overflow-x: auto;
		}

		.playground-rail a {
			white-space: nowrap;
		}
	}
</style>
