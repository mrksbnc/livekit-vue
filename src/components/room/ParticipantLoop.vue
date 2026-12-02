<script setup lang="ts">
	import type { Participant } from 'livekit-client';

	import ParticipantContextProvider from '@/components/context/ParticipantContextProvider.vue';

	export type ParticipantLoopProps = {
		/** The participants to loop over, such as `participants` from `useParticipants`. */
		participants: Participant[];
	};

	defineProps<ParticipantLoopProps>();

	defineSlots<{ default?: (props: { participant: Participant }) => unknown }>();
</script>

<template>
	<ParticipantContextProvider
		v-for="participant in participants"
		:key="participant.identity"
		:participant="participant"
	>
		<slot :participant="participant" />
	</ParticipantContextProvider>
</template>
