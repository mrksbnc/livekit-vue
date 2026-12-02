<template>
	<figure class="code-block">
		<figcaption
			v-if="label !== undefined"
			class="code-block-label"
		>
			{{ label }}
		</figcaption>
		<pre class="code-block-body"><code>{{ code }}</code></pre>
		<button
			type="button"
			class="code-block-copy"
			:aria-label="copied ? 'Copied' : `Copy ${label ?? 'code'}`"
			@click="onCopy"
		>
			{{ copied ? 'Copied' : 'Copy' }}
		</button>
	</figure>
</template>

<script setup lang="ts">
	import { log } from '@livekit/components-core';
	import { useClipboard } from '@vueuse/core';

	const props = defineProps<{
		code: string;
		label?: string;
	}>();

	const { copy, copied } = useClipboard({ legacy: true });

	function onCopy(): void {
		copy(props.code).catch((error: unknown) => {
			log.warn('could not copy the snippet', error);
		});
	}
</script>

<style scoped>
	.code-block {
		position: relative;
		margin: 0;
		border: 1px solid var(--site-line);
		border-radius: var(--site-radius);
		background: var(--site-code-bg);
	}

	.code-block-label {
		padding: 0.625rem 1rem;
		border-bottom: 1px solid var(--site-line);
		color: var(--site-muted);
		font-family: var(--site-mono);
		font-size: 0.75rem;
	}

	.code-block-body {
		margin: 0;
		padding: 1rem 5rem 1rem 1rem;
		overflow-x: auto;
		font-family: var(--site-mono);
		font-size: 0.8125rem;
		line-height: 1.7;
		tab-size: 2;
	}

	.code-block-copy {
		position: absolute;
		top: 0.375rem;
		right: 0.375rem;
		padding: 0.25rem 0.625rem;
		border: 1px solid var(--site-line);
		border-radius: calc(var(--site-radius) - 0.125rem);
		background: var(--site-bg);
		color: var(--site-muted);
		font: inherit;
		font-size: 0.75rem;
		cursor: pointer;
	}

	.code-block-copy:hover {
		color: var(--site-fg);
	}

	.code-block-copy:focus-visible {
		outline: 2px solid var(--site-focus);
		outline-offset: 2px;
	}
</style>
