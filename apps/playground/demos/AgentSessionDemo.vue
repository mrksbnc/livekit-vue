<template>
	<SessionProvider :session="session">
		<div class="demo-column">
			<p
				v-if="error !== undefined"
				class="demo-error demo-banner"
				role="alert"
			>
				{{ error }}
			</p>
			<AgentSessionStage @end="end" />
		</div>
	</SessionProvider>
</template>

<script setup lang="ts">
	import { TokenSource } from 'livekit-client';
	import { onBeforeUnmount, onMounted, ref } from 'vue';

	import { SessionProvider, useSession } from '@mrksbnc/livekit-vue';

	import type { DemoEmits, DemoProps } from '../types.ts';
	import AgentSessionStage from './AgentSessionStage.vue';

	const props = defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const session = useSession(
		TokenSource.literal({ serverUrl: props.serverUrl, participantToken: props.token }),
	);

	const error = ref<string | undefined>();

	function describe(value: unknown): string {
		return value instanceof Error ? value.message : String(value);
	}

	function end(): void {
		session
			.end()
			.then(() => {
				emits('leave');
			})
			.catch((value: unknown) => {
				error.value = describe(value);
			});
	}

	onMounted(() => {
		session.start({ tracks: { microphone: { enabled: true } } }).catch((value: unknown) => {
			error.value = describe(value);
		});
	});

	onBeforeUnmount(() => {
		session.end().catch(() => undefined);
	});
</script>
