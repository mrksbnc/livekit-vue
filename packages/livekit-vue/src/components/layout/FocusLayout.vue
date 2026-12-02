<template>
	<ParticipantTile
		:track-ref="trackRef"
		:size="size"
		:unstyled="unstyled"
		@participant-click="emits('participantClick', $event)"
	/>
</template>

<script setup lang="ts">
	import type {
		ParticipantClickEvent,
		TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';

	import ParticipantTile from '@/components/participant/ParticipantTile.vue';
	import type { LkStyleProps } from '@/components/style';

	export interface FocusLayoutProps extends LkStyleProps {
		trackRef?: TrackReferenceOrPlaceholder;
	}

	withDefaults(defineProps<FocusLayoutProps>(), {
		trackRef: undefined,
		size: undefined,
		unstyled: undefined,
	});

	const emits = defineEmits<{ participantClick: [event: ParticipantClickEvent] }>();
</script>
