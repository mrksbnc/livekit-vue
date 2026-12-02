<script setup lang="ts">
	import type { Participant } from 'livekit-client';
	import { watch } from 'vue';

	import { useProvideParticipantContext } from '@/context/participant.context';

	const props = defineProps<{
		/** The participant to provide to the components inside. */
		participant: Participant;
	}>();

	defineSlots<{ default?: () => unknown }>();

	const context = useProvideParticipantContext(props.participant);
	watch(
		() => props.participant,
		(participant) => {
			context.value = participant;
		},
	);
</script>

<template>
	<slot />
</template>
