<script setup lang="ts">
	import type {
		ParticipantClickEvent,
		TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';

	import ParticipantTile from '@/components/participant/ParticipantTile.vue';
	import type { LkStyleProps } from '@/components/style';

	export type FocusLayoutProps = LkStyleProps & {
		/** The track to focus. Defaults to the track reference from the context. */
		trackRef?: TrackReferenceOrPlaceholder;
	};

	withDefaults(defineProps<FocusLayoutProps>(), {
		trackRef: undefined,
		size: undefined,
		unstyled: undefined,
	});

	const emit = defineEmits<{ participantClick: [event: ParticipantClickEvent] }>();
</script>

<template>
	<ParticipantTile
		:track-ref="trackRef"
		:size="size"
		:unstyled="unstyled"
		@participant-click="emit('participantClick', $event)"
	/>
</template>
