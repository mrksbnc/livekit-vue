<template>
	<audio
		ref="element"
		v-bind="attributes"
	/>
</template>

<script setup lang="ts">
	import {
		log,
		type TrackReference,
		type TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';
	import { RemoteAudioTrack, RemoteTrackPublication } from 'livekit-client';
	import { computed, useTemplateRef, watch } from 'vue';

	import { useMediaTrackBySourceOrName } from '@/composables/useMediaTrackBySourceOrName';
	import { useMaybeTrackRefContext } from '@/context/track-reference.context';

	export interface AudioTrackProps {
		trackRef?: TrackReference;
		volume?: number;
		muted?: boolean;
	}

	const props = withDefaults(defineProps<AudioTrackProps>(), {
		trackRef: undefined,
		volume: undefined,
		muted: undefined,
	});

	const emits = defineEmits<{
		subscriptionStatusChanged: [subscribed: boolean];
	}>();

	const contextTrackRef = useMaybeTrackRefContext();
	const element = useTemplateRef<HTMLAudioElement>('element');

	const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
		const trackRef = props.trackRef ?? contextTrackRef?.value;

		if (trackRef === undefined) {
			throw new Error('AudioTrack needs a trackRef prop or a track reference context.');
		}

		return trackRef;
	});

	const { isSubscribed, track, publication, attributes } = useMediaTrackBySourceOrName({
		get observerOptions() {
			return trackReference.value;
		},
		options: { element },
	});

	watch(isSubscribed, (subscribed) => emits('subscriptionStatusChanged', subscribed), {
		immediate: true,
	});

	watch(
		[track, () => props.volume],
		([currentTrack, volume]) => {
			if (currentTrack === undefined || volume === undefined) {
				return;
			}

			if (currentTrack instanceof RemoteAudioTrack) {
				currentTrack.setVolume(volume);
			} else {
				log.warn('AudioTrack: the volume can only be set on a remote audio track.');
			}
		},
		{ immediate: true },
	);

	watch(
		[publication, () => props.muted],
		([pub, muted]) => {
			if (pub === undefined || muted === undefined) {
				return;
			}

			if (pub instanceof RemoteTrackPublication) {
				pub.setEnabled(!muted);
			} else {
				log.warn('AudioTrack: only a remote track can be muted.');
			}
		},
		{ immediate: true },
	);
</script>
