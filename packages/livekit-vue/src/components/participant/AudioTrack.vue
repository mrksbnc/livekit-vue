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

	import {
		silenceForOutput,
		useAudioOutput,
		wasSilencedForOutput,
	} from '#/composables/useAudioOutput.ts';
	import { useMediaTrackBySourceOrName } from '#/composables/useMediaTrackBySourceOrName.ts';
	import { useMaybeTrackRefContext } from '#/context/track-reference.context.ts';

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
	const { enabled: outputEnabled } = useAudioOutput();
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

	// The output of the room mutes the track through its volume, so it stays subscribed and plays
	// again at once.
	watch(
		[track, () => props.volume, outputEnabled],
		([currentTrack, volume, playing]) => {
			if (!(currentTrack instanceof RemoteAudioTrack)) {
				if (currentTrack !== undefined && volume !== undefined) {
					log.warn('AudioTrack: the volume can only be set on a remote audio track.');
				}

				return;
			}

			if (!playing) {
				silenceForOutput(currentTrack);

				return;
			}

			// A track that the output silenced gets its volume back, also from a component that
			// was not there then. Any other track keeps the volume that it has.
			const wasSilenced = wasSilencedForOutput(currentTrack);

			if (volume !== undefined) {
				currentTrack.setVolume(volume);
			} else if (wasSilenced) {
				currentTrack.setVolume(1);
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
