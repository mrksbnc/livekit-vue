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
				v-if="joined !== undefined"
				:key="joinCount"
				:server-url="joined.serverUrl"
				:token="joined.token"
				:encryption="joined.encryption"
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

				<TokenBanner :can-request-token="canRequestToken" />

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
						<input
							v-model.trim="token"
							type="password"
							autocomplete="off"
							spellcheck="false"
							required
						/>
					</label>
					<div
						v-if="activeDemo.canEncrypt"
						class="playground-encryption"
					>
						<label class="playground-checkbox">
							<input
								v-model="isEncrypted"
								type="checkbox"
							/>
							<span>Encrypt the room end to end</span>
						</label>
						<label
							v-if="isEncrypted"
							class="playground-field"
						>
							<span>Passphrase, the same for all participants</span>
							<input
								v-model="passphrase"
								type="password"
								autocomplete="off"
								spellcheck="false"
								required
							/>
						</label>
					</div>
					<div class="playground-actions">
						<button
							type="submit"
							class="site-button site-button-primary"
							:disabled="!isComplete || isRequestingToken"
						>
							Join the room
						</button>
						<button
							v-if="canRequestToken"
							type="button"
							class="site-button"
							:disabled="isRequestingToken"
							@click="generateToken"
						>
							Generate a token
						</button>
					</div>
				</form>

				<p
					v-if="lastError !== undefined"
					class="playground-error"
					role="alert"
				>
					{{ lastError }}
				</p>
			</section>
		</main>
	</div>
</template>

<script setup lang="ts">
	import { computed, ref, shallowRef, watch } from 'vue';

	import type { RoomEncryptionOptions } from '@mrksbnc/livekit-vue';

	import TokenBanner from '../components/TokenBanner.vue';
	import { usePlaygroundConnection } from '../connection.ts';
	import { DEMOS, findDemo } from '../demos.ts';
	import { createEncryption } from '../encryption.ts';
	import { href, PAGE } from '../router.ts';
	import type { Demo } from '../types.ts';

	const props = defineProps<{
		demoId?: string;
	}>();

	const { serverUrl, token, isComplete, canRequestToken, isRequestingToken, requestToken } =
		usePlaygroundConnection();

	interface JoinedConnection {
		readonly serverUrl: string;
		readonly token: string;
		readonly encryption?: RoomEncryptionOptions;
	}

	const joined = shallowRef<JoinedConnection | undefined>();
	const joinCount = ref<number>(0);
	const lastError = ref<string | undefined>();
	const isEncrypted = ref<boolean>(false);
	const passphrase = ref<string>('');

	const activeDemo = computed<Demo>(() => {
		return findDemo(props.demoId);
	});

	const activeIndex = computed<number>(() => {
		return DEMOS.indexOf(activeDemo.value);
	});

	watch(activeDemo, () => {
		lastError.value = undefined;
		joined.value = undefined;
	});

	function number(index: number): string {
		return String(index + 1).padStart(2, '0');
	}

	function join(): void {
		lastError.value = undefined;
		joinCount.value += 1;
		joined.value = {
			serverUrl: serverUrl.value,
			token: token.value,
			encryption:
				activeDemo.value.canEncrypt && isEncrypted.value
					? createEncryption(passphrase.value)
					: undefined,
		};
	}

	async function generateToken(): Promise<void> {
		lastError.value = undefined;

		try {
			await requestToken();
		} catch (error: unknown) {
			lastError.value = error instanceof Error ? error.message : String(error);
		}
	}

	function leave(): void {
		joined.value = undefined;
	}

	function onError(error: Error): void {
		lastError.value = error.message;
		joined.value = undefined;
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

	.playground-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.playground-field {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		color: var(--site-muted);
		font-size: 0.8125rem;
	}

	.playground-field input {
		padding: 0.625rem 0.75rem;
		border: 1px solid var(--site-line-strong);
		border-radius: var(--site-radius);
		background: transparent;
		color: var(--site-fg);
		font: inherit;
		font-size: 0.875rem;
	}

	.playground-encryption {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.playground-checkbox {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--site-fg);
		font-size: 0.875rem;
	}

	.playground-checkbox input {
		margin: 0;
		accent-color: var(--site-fg);
	}

	.playground-field input:focus-visible {
		border-color: var(--site-fg);
		outline: none;
	}

	.playground-error {
		margin: 1.5rem 0 0;
		color: var(--vlk-danger-text);
		font-size: 0.875rem;
	}

	@media (width < 48rem) {
		.playground {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}

		.playground-rail {
			padding: 0.5rem var(--site-gutter);
			border-inline-end: 0;
			border-bottom: 1px solid var(--site-line);
		}

		.playground-rail .site-eyebrow {
			display: none;
		}

		.playground-rail ol {
			flex-direction: row;
			overflow-x: auto;
			scrollbar-width: none;
		}

		.playground-rail a {
			white-space: nowrap;
		}
	}

	@media (pointer: coarse) {
		/* iOS zooms the page in on a field with a smaller text. */
		.playground-field input {
			font-size: 1rem;
		}

		.playground-checkbox {
			min-height: 2.5rem;
		}
	}
</style>
