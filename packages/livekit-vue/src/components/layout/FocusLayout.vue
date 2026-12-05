<template>
	<ParticipantTile
		:key="tileKey"
		:track-ref="trackRef"
		:size="size"
		:unstyled="unstyled"
		@participant-click="emits('participantClick', $event)"
	/>
</template>

<script setup lang="ts">
	import {
		getTrackReferenceId,
		type ParticipantClickEvent,
		type TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';
	import { computed } from 'vue';

	import ParticipantTile from '#/components/participant/ParticipantTile.vue';
	import type { LkStyleProps } from '#/components/style.ts';

	export interface FocusLayoutProps extends LkStyleProps {
		trackRef?: TrackReferenceOrPlaceholder;
	}

	const props = withDefaults(defineProps<FocusLayoutProps>(), {
		trackRef: undefined,
		size: undefined,
		unstyled: undefined,
	});

	const emits = defineEmits<{ participantClick: [event: ParticipantClickEvent] }>();

	const tileKey = computed<string | undefined>(() => {
		return props.trackRef === undefined ? undefined : String(getTrackReferenceId(props.trackRef));
	});
</script>
