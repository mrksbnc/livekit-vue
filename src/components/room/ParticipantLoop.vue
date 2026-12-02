<template>
	<ParticipantContextProvider
		v-for="participant in participants"
		:key="participant.identity"
		:participant="participant"
	>
		<slot :participant="participant" />
	</ParticipantContextProvider>
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';

	import ParticipantContextProvider from '@/components/context/ParticipantContextProvider.vue';

	export interface ParticipantLoopProps {
		participants: Participant[];
	}

	defineProps<ParticipantLoopProps>();

	defineSlots<{ default?: (props: { participant: Participant }) => unknown }>();
</script>
