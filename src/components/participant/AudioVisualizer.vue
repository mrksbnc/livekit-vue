<script setup lang="ts">
	import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useMultibandTrackVolume } from '@/composables/useTrackVolume';
	import { useMaybeTrackRefContext } from '@/context/track_reference.context';

	export type AudioVisualizerProps = LkStyleProps & {
		/** The track to visualize. Defaults to the track reference from the context. */
		trackRef?: TrackReferenceOrPlaceholder;
	};

	const props = withDefaults(defineProps<AudioVisualizerProps>(), { trackRef: undefined });

	const svgWidth = 200;
	const svgHeight = 90;
	const barWidth = 6;
	const barSpacing = 4;
	const volMultiplier = 50;
	const barCount = 7;
	const offsetX = (svgWidth - barCount * (barWidth + barSpacing)) / 2;

	const contextTrackRef = useMaybeTrackRefContext();
	const target = computed(() => props.trackRef ?? contextTrackRef?.value);

	const { frequencyBands } = useMultibandTrackVolume({
		trackOrTrackReference: target,
		options: { bands: barCount, loPass: 300 },
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-audio-visualizer']);
</script>

<template>
	<svg
		v-bind="styleAttrs"
		width="100%"
		height="100%"
		:viewBox="`0 0 ${svgWidth} ${svgHeight}`"
	>
		<rect
			x="0"
			y="0"
			width="100%"
			height="100%"
		/>
		<g :transform="`translate(${offsetX}, 0)`">
			<rect
				v-for="(volume, index) in frequencyBands"
				:key="index"
				:x="index * (barWidth + barSpacing)"
				:y="svgHeight / 2 - (volume * volMultiplier) / 2"
				:width="barWidth"
				:height="volume * volMultiplier"
			/>
		</g>
	</svg>
</template>
