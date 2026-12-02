<template>
	<div
		class="playground"
		:data-lk-theme="theme"
	>
		<aside class="playground-sidebar">
			<header class="playground-brand">
				<h1>LiveKit Vue</h1>
				<p>Playground</p>
			</header>

			<nav
				class="playground-nav"
				aria-label="Demos"
			>
				<button
					v-for="demo in DEMOS"
					:key="demo.id"
					type="button"
					class="playground-nav-item"
					:aria-current="demo.id === activeDemo.id ? 'page' : undefined"
					@click="selectDemo(demo)"
				>
					<span class="playground-nav-title">{{ demo.title }}</span>
					<span class="playground-nav-description">{{ demo.description }}</span>
				</button>
			</nav>

			<form
				class="playground-connection"
				@submit.prevent="join"
			>
				<label class="playground-field">
					<span>Server URL</span>
					<input
						v-model.trim="serverUrl"
						class="lk-form-control"
						type="url"
						placeholder="wss://your-project.livekit.cloud"
						autocomplete="off"
						required
					/>
				</label>
				<label class="playground-field">
					<span>Token</span>
					<textarea
						v-model.trim="token"
						class="lk-form-control"
						rows="4"
						spellcheck="false"
						required
					/>
				</label>
				<button
					type="submit"
					class="lk-button"
					:disabled="!isComplete"
				>
					{{ isJoined ? 'Rejoin' : 'Join' }}
				</button>
			</form>

			<label class="playground-field playground-theme">
				<span>Theme</span>
				<select
					v-model="theme"
					class="lk-form-control"
				>
					<option :value="THEME.dark">Dark</option>
					<option :value="THEME.light">Light</option>
				</select>
			</label>
		</aside>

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
				class="playground-intro"
			>
				<h2>{{ activeDemo.title }}</h2>
				<p>{{ activeDemo.description }}</p>
				<p
					v-if="lastError !== undefined"
					class="demo-error"
					role="alert"
				>
					{{ lastError }}
				</p>
				<p v-if="!isComplete">Enter a server URL and a participant token, then join.</p>
			</section>
		</main>
	</div>
</template>

<script setup lang="ts">
	import { useLocalStorage, useUrlSearchParams } from '@vueuse/core';
	import { computed, ref } from 'vue';

	import { usePlaygroundConnection } from './connection';
	import { DEMOS, findDemo } from './demos';
	import { THEME, type Demo, type Theme } from './types';

	const { serverUrl, token, isComplete } = usePlaygroundConnection();

	const params = useUrlSearchParams('hash-params');
	const theme = useLocalStorage<Theme>('lk-playground-theme', THEME.dark);

	const isJoined = ref<boolean>(false);
	const joinCount = ref<number>(0);
	const lastError = ref<string | undefined>();

	const activeDemo = computed<Demo>(() => {
		return findDemo(params.demo);
	});

	function selectDemo(demo: Demo): void {
		params.demo = demo.id;
		lastError.value = undefined;
		isJoined.value = false;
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
		grid-template-columns: 18rem 1fr;
		height: 100%;
		background: var(--lk-bg);
		color: var(--lk-fg);
	}

	.playground-sidebar {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding: 1.25rem;
		overflow-y: auto;
		border-inline-end: 1px solid var(--lk-border-color);
	}

	.playground-brand h1 {
		margin: 0;
		font-size: 1.25rem;
	}

	.playground-brand p {
		margin: 0;
		color: var(--lk-fg-muted);
	}

	.playground-nav {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.playground-nav-item {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		padding: 0.5rem 0.75rem;
		border: 0;
		border-radius: var(--lk-radius);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
	}

	.playground-nav-item:hover,
	.playground-nav-item[aria-current='page'] {
		background: var(--lk-bg-2);
	}

	.playground-nav-title {
		font-weight: 600;
	}

	.playground-nav-description {
		font-size: 0.8125rem;
		color: var(--lk-fg-muted);
	}

	.playground-connection {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.playground-field {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: 0.875rem;
	}

	.playground-field textarea {
		resize: vertical;
		font-family: ui-monospace, monospace;
		font-size: 0.75rem;
	}

	.playground-theme {
		margin-top: auto;
	}

	.playground-stage {
		position: relative;
		min-width: 0;
		min-height: 0;
	}

	.playground-intro {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100%;
		padding: 2rem;
		text-align: center;
	}

	.playground-intro p {
		max-width: 32rem;
		color: var(--lk-fg-muted);
	}
</style>
