<template>
	<div
		v-bind="styleAttrs"
		:data-lk-va-state="state"
	>
		<template
			v-for="(bar, index) in bars"
			:key="index"
		>
			<slot
				:index="index"
				:volume="bar.volume"
				:highlighted="bar.attrs['data-lk-highlighted']"
				:attrs="bar.attrs"
			>
				<span v-bind="bar.attrs" />
			</slot>
		</template>
	</div>
</template>

<script setup lang="ts">
	import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import type { LocalAudioTrack, RemoteAudioTrack } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useBarAnimator } from '#/composables/useBarAnimator.ts';
	import { useMultibandTrackVolume } from '#/composables/useTrackVolume.ts';
	import { useMaybeTrackRefContext } from '#/context/track-reference.context.ts';
	import type { AgentState } from '#/types/agent.types.ts';

	export interface BarVisualizerOptions {
		maxHeight?: number;
		minHeight?: number;
	}

	export interface BarVisualizerProps extends LkStyleProps {
		state?: AgentState;
		barCount?: number;
		trackRef?: TrackReferenceOrPlaceholder;
		track?: LocalAudioTrack | RemoteAudioTrack;
		options?: BarVisualizerOptions;
	}

	export interface BarVisualizerBarAttrs {
		class: string[];
		style: { height: string };
		'data-lk-highlighted': boolean;
		'data-lk-bar-index': number;
	}

	const props = withDefaults(defineProps<BarVisualizerProps>(), {
		state: undefined,
		barCount: 15,
		trackRef: undefined,
		track: undefined,
		options: undefined,
	});

	defineSlots<{
		default?: (props: {
			index: number;
			volume: number;
			highlighted: boolean;
			attrs: BarVisualizerBarAttrs;
		}) => unknown;
	}>();

	const contextTrackRef = useMaybeTrackRefContext();
	const { highlightedIndices } = useBarAnimator({
		state: () => props.state,
		columns: () => props.barCount,
		interval: () => sequencerInterval(props.state, props.barCount),
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-audio-bar-visualizer']);

	const target = computed<
		TrackReferenceOrPlaceholder | LocalAudioTrack | RemoteAudioTrack | undefined
	>(() => {
		return props.trackRef ?? props.track ?? contextTrackRef?.value;
	});

	const { frequencyBands } = useMultibandTrackVolume({
		trackOrTrackReference: target,
		get options() {
			return { bands: props.barCount, loPass: 100, hiPass: 200 };
		},
	});

	const bars = computed<{ volume: number; attrs: BarVisualizerBarAttrs }[]>(() => {
		const minHeight = props.options?.minHeight ?? 20;
		const maxHeight = props.options?.maxHeight ?? 100;

		return frequencyBands.value.map((volume, index) => {
			const highlighted = highlightedIndices.value.includes(index);

			return {
				volume,
				attrs: {
					class: highlighted ? ['lk-audio-bar', 'lk-highlighted'] : ['lk-audio-bar'],
					style: { height: `${Math.min(maxHeight, Math.max(minHeight, volume * 100 + 5))}%` },
					'data-lk-highlighted': highlighted,
					'data-lk-bar-index': index,
				},
			};
		});
	});

	function sequencerInterval(state: AgentState | undefined, barCount: number): number {
		switch (state) {
			case 'connecting':
				return 2000 / barCount;
			case 'initializing':
				return 2000;
			case 'listening':
				return 500;
			case 'thinking':
				return 150;
			default:
				return 1000;
		}
	}
</script>
