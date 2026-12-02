<template>
	<TrackRefContextProvider
		v-for="trackRef in tracks"
		:key="getTrackReferenceId(trackRef)"
		:track-ref="trackRef"
	>
		<slot :track-ref="trackRef" />
	</TrackRefContextProvider>
</template>

<script setup lang="ts">
	import { getTrackReferenceId, type TrackReferenceOrPlaceholder } from '@livekit/components-core';

	import TrackRefContextProvider from '@/components/context/TrackRefContextProvider.vue';

	export interface TrackLoopProps {
		tracks: TrackReferenceOrPlaceholder[];
	}

	defineProps<TrackLoopProps>();

	defineSlots<{ default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown }>();
</script>
