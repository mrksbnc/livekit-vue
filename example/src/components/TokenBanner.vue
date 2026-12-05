<template>
	<aside
		v-if="configured === false || !hidden"
		class="token-banner"
		:data-tone="configured === false ? 'warning' : 'info'"
		aria-label="Access tokens"
	>
		<KeyIcon class="token-banner-icon" />
		<div class="token-banner-body">
			<template v-if="configured === false">
				<p class="token-banner-title">The server has no LiveKit credentials</p>
				<p class="token-banner-text">
					Copy <code>.env.example</code> to <code>.env.local</code> in the
					<code>example</code> folder, and set <code>LIVEKIT_URL</code>,
					<code>LIVEKIT_API_KEY</code> and <code>LIVEKIT_API_SECRET</code>. The dev server restarts
					when you save the file. Your LiveKit Cloud project lists its URL and its API keys in its
					settings.
				</p>
			</template>
			<template v-else>
				<p class="token-banner-title">How you get an access token</p>
				<p class="token-banner-text">
					Each participant joins with an access token that your API key signs. Here the Vite server
					signs it at <code>/api/token</code> with the key and the secret from
					<code>.env.local</code>, so the secret never reaches the browser. In your app, sign the
					token in your backend after you check who the user is.
				</p>
			</template>
			<p class="token-banner-links">
				<a
					:href="README_URL"
					target="_blank"
					rel="noreferrer"
				>
					Set up the example
				</a>
				<a
					:href="DOCS_URL"
					target="_blank"
					rel="noreferrer"
				>
					LiveKit authentication docs
				</a>
			</p>
		</div>
		<button
			v-if="configured !== false"
			class="lk-button token-banner-hide"
			type="button"
			@click="hide"
		>
			Hide
		</button>
	</aside>
</template>

<script setup lang="ts">
	import { onMounted, ref } from 'vue';

	import { fetchConfigured } from '../lib/api.ts';
	import KeyIcon from './KeyIcon.vue';

	const HIDDEN_KEY = 'livekit-vue-example:token-banner-hidden';
	const README_URL =
		'https://github.com/mrksbnc/livekit-vue/tree/main/example#how-the-app-gets-a-token';
	const DOCS_URL = 'https://docs.livekit.io/frontends/build/authentication/';

	const configured = ref<boolean>();
	const hidden = ref<boolean>(localStorage.getItem(HIDDEN_KEY) === 'true');

	function hide(): void {
		hidden.value = true;
		localStorage.setItem(HIDDEN_KEY, 'true');
	}

	onMounted(() => {
		fetchConfigured()
			.then((value) => (configured.value = value))
			.catch(() => (configured.value = undefined));
	});
</script>

<style scoped>
	.token-banner {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
		padding: 0.875rem 1rem;
		font-size: var(--vlk-font-size-sm);
		line-height: 1.5;
		color: var(--vlk-fg-muted);
		background-color: var(--vlk-bg-2);
		border: 1px solid var(--vlk-border-color);
		border-radius: 0.75rem;
	}

	.token-banner[data-tone='warning'] {
		background-color: color-mix(in srgb, var(--vlk-danger-bg) 10%, var(--vlk-bg-2));
		border-color: color-mix(in srgb, var(--vlk-danger-bg) 45%, transparent);
	}

	.token-banner-icon {
		flex: none;
		inline-size: 1rem;
		block-size: 1rem;
		margin-block-start: 0.125rem;
		color: var(--vlk-fg);
	}

	.token-banner-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.25rem;
		min-inline-size: 0;
	}

	.token-banner-title,
	.token-banner-text,
	.token-banner-links {
		margin: 0;
	}

	.token-banner-title {
		font-weight: 600;
		color: var(--vlk-fg);
	}

	.token-banner code {
		font-family: var(--vlk-font-mono);
		font-size: 0.75rem;
		color: var(--vlk-fg);
	}

	.token-banner-links {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-block-start: 0.25rem;
	}

	.token-banner-links a {
		font-weight: 500;
		color: var(--vlk-fg);
		text-underline-offset: 0.2em;
	}

	.token-banner-hide {
		flex: none;
		min-block-size: 2rem;
		padding-inline: 0.75rem;
	}

	@media (width <= 480px) {
		.token-banner {
			flex-wrap: wrap;
		}

		.token-banner-body {
			flex-basis: calc(100% - 1.75rem);
		}

		.token-banner-hide {
			margin-inline-start: 1.75rem;
		}
	}
</style>
