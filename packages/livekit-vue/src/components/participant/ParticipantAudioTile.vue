<template>
	<div
		v-bind="{ ...styleAttrs, ...attributes }"
		@click="onClick"
	>
		<TrackRefContextProvider :track-ref="trackReference">
			<ParticipantContextProvider :participant="trackReference.participant">
				<slot :track-ref="trackReference">
					<AudioTrack
						v-if="isTrackReference(trackReference)"
						:track-ref="trackReference"
					/>
					<BarVisualizer
						:bar-count="7"
						:options="{ minHeight: 8 }"
					/>
					<RaisedHandIndicator />
					<div class="lk-participant-metadata">
						<div class="lk-participant-metadata-item">
							<TrackMutedIndicator :track-ref="trackReference" />
							<ParticipantName />
						</div>
						<ConnectionQualityIndicator class="lk-participant-metadata-item" />
					</div>
				</slot>
			</ParticipantContextProvider>
		</TrackRefContextProvider>
	</div>
</template>

<script setup lang="ts">
	import {
		isTrackReference,
		type ParticipantClickEvent,
		type TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';
	import { computed } from 'vue';

	import ParticipantContextProvider from '#/components/context/ParticipantContextProvider.vue';
	import TrackRefContextProvider from '#/components/context/TrackRefContextProvider.vue';
	import { useStyleAttrs } from '#/components/style.ts';
	import { useParticipantTile } from '#/composables/useParticipantTile.ts';
	import { useMaybeTrackRefContext } from '#/context/track-reference.context.ts';

	import AudioTrack from './AudioTrack.vue';
	import BarVisualizer from './BarVisualizer.vue';
	import ConnectionQualityIndicator from './ConnectionQualityIndicator.vue';
	import ParticipantName from './ParticipantName.vue';
	import type { ParticipantTileProps } from './ParticipantTile.vue';
	import RaisedHandIndicator from './RaisedHandIndicator.vue';
	import TrackMutedIndicator from './TrackMutedIndicator.vue';

	const props = withDefaults(defineProps<ParticipantTileProps>(), {
		trackRef: undefined,
		disableSpeakingIndicator: undefined,
	});

	const emits = defineEmits<{ participantClick: [event: ParticipantClickEvent] }>();

	defineSlots<{
		default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown;
	}>();

	const contextTrackRef = useMaybeTrackRefContext();
	const styleAttrs = useStyleAttrs(props, () => [
		'lk-participant-tile',
		'lk-participant-audio-tile',
	]);

	const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
		const trackRef = props.trackRef ?? contextTrackRef?.value;

		if (trackRef === undefined) {
			throw new Error('ParticipantAudioTile needs a trackRef prop or a track reference context.');
		}

		return trackRef;
	});

	const { attributes, onClick } = useParticipantTile({
		get trackRef() {
			return trackReference.value;
		},
		get disableSpeakingIndicator() {
			return props.disableSpeakingIndicator;
		},
		onParticipantClick: (event) => emits('participantClick', event),
	});
</script>
