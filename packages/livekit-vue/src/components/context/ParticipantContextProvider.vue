<template>
	<slot />
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';
	import { watch } from 'vue';

	import { useProvideParticipantContext } from '#/context/participant.context.ts';

	interface ParticipantContextProviderProps {
		participant: Participant;
	}

	const props = defineProps<ParticipantContextProviderProps>();

	defineSlots<{ default?: () => unknown }>();

	const context = useProvideParticipantContext(props.participant);

	watch(
		() => props.participant,
		(participant) => {
			context.value = participant;
		},
	);
</script>
