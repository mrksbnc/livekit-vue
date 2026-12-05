<template>
	<slot />
</template>

<script setup lang="ts">
	import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { watch } from 'vue';

	import { useProvideTrackRefContext } from '#/context/track-reference.context.ts';

	interface TrackRefContextProviderProps {
		trackRef: TrackReferenceOrPlaceholder;
	}

	const props = defineProps<TrackRefContextProviderProps>();

	defineSlots<{ default?: () => unknown }>();

	const context = useProvideTrackRefContext(props.trackRef);

	watch(
		() => props.trackRef,
		(trackRef) => {
			context.value = trackRef;
		},
	);
</script>
