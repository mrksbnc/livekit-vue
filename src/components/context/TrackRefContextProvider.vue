<script setup lang="ts">
	import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { watch } from 'vue';

	import { useProvideTrackRefContext } from '@/context/track_reference.context';

	const props = defineProps<{
		/** The track reference to provide to the components inside. */
		trackRef: TrackReferenceOrPlaceholder;
	}>();

	defineSlots<{ default?: () => unknown }>();

	const context = useProvideTrackRefContext(props.trackRef);
	watch(
		() => props.trackRef,
		(trackRef) => {
			context.value = trackRef;
		},
	);
</script>

<template>
	<slot />
</template>
