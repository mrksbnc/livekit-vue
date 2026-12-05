<template>
	<aside
		class="token-banner"
		aria-label="Access tokens"
	>
		<svg
			class="token-banner-icon"
			viewBox="0 0 16 16"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<circle
				cx="5"
				cy="11"
				r="3"
			/>
			<path d="m7.2 8.8 6.3-6.3M11.5 4.5l1.5 1.5M9.5 6.5 11 8" />
		</svg>

		<div class="token-banner-body">
			<template v-if="canRequestToken">
				<p class="token-banner-title">This dev server signs tokens for you</p>
				<p class="token-banner-text">
					<strong>Generate a token</strong> asks the dev server for a token. It signs the token with
					the API key and the secret from <code>.env.local</code> at the root of the repository, for
					the <code>livekit-vue-playground</code> room. Each token has a new identity, so you can
					join from two tabs.
				</p>
			</template>
			<template v-else>
				<p class="token-banner-title">Bring a server URL and a token</p>
				<p class="token-banner-text">
					A participant joins a LiveKit room with an access token that your API key signs on a
					server. This site has no server, so create a token elsewhere, and paste it here with the
					URL of your LiveKit server. This browser keeps both in its local storage. To have tokens
					signed for you, run the playground locally.
				</p>
			</template>

			<p class="token-banner-links">
				<a
					v-if="!canRequestToken"
					:href="`${REPOSITORY_URL}#run-the-playground-and-storybook`"
					target="_blank"
					rel="noreferrer"
				>
					Run the playground locally
				</a>
				<a
					href="https://docs.livekit.io/frontends/build/authentication/"
					target="_blank"
					rel="noreferrer"
				>
					LiveKit authentication docs
				</a>
			</p>
		</div>
	</aside>
</template>

<script setup lang="ts">
	import { REPOSITORY_URL } from '../site.ts';

	defineProps<{
		canRequestToken: boolean;
	}>();
</script>

<style scoped>
	.token-banner {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
		margin-top: 2rem;
		padding: 0.875rem 1rem;
		border: 1px solid var(--site-line);
		border-radius: var(--site-radius);
		background: var(--site-surface);
		color: var(--site-muted);
		font-size: 0.8125rem;
		line-height: 1.55;
	}

	.token-banner-icon {
		flex: none;
		width: 1rem;
		height: 1rem;
		margin-top: 0.125rem;
		color: var(--site-fg);
	}

	.token-banner-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.token-banner-title,
	.token-banner-text,
	.token-banner-links {
		margin: 0;
	}

	.token-banner-title,
	.token-banner strong {
		color: var(--site-fg);
		font-weight: 500;
	}

	.token-banner code {
		color: var(--site-fg);
		font-family: var(--site-mono);
		font-size: 0.75rem;
	}

	.token-banner-links {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 0.25rem;
	}

	.token-banner-links a {
		color: var(--site-fg);
		font-weight: 500;
		text-underline-offset: 0.2em;
	}
</style>
