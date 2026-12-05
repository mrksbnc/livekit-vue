<template>
	<div
		class="lk-room-audio-renderer"
		hidden
	>
		<AudioTrack
			v-for="trackRef in audioTracks"
			:key="getTrackReferenceId(trackRef)"
			:track-ref="trackRef"
			:volume="volume"
			:muted="muted"
		/>
	</div>
</template>

<script setup lang="ts">
	import {
		getTrackReferenceId,
		isTrackReference,
		type TrackReference,
	} from '@livekit/components-core';
	import { Track, type Room } from 'livekit-client';
	import { computed } from 'vue';

	import AudioTrack from '#/components/participant/AudioTrack.vue';
	import { useTracks } from '#/composables/useTracks.ts';

	export interface RoomAudioRendererProps {
		room?: Room;
		volume?: number;
		muted?: boolean;
	}

	const props = withDefaults(defineProps<RoomAudioRendererProps>(), {
		room: undefined,
		volume: undefined,
		muted: undefined,
	});

	const { trackReferences } = useTracks(
		[Track.Source.Microphone, Track.Source.ScreenShareAudio, Track.Source.Unknown],
		{ updateOnlyOn: [], onlySubscribed: true, room: props.room },
	);

	const audioTracks = computed<TrackReference[]>(() => {
		return trackReferences.value
			.filter(isTrackReference)
			.filter((ref) => !ref.participant.isLocal && ref.publication.kind === Track.Kind.Audio);
	});
</script>
