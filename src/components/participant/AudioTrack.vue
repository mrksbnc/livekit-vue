<script setup lang="ts">
	import type { TrackReference, TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { RemoteAudioTrack, RemoteTrackPublication } from 'livekit-client';
	import { computed, useTemplateRef, watch } from 'vue';

	import { useMediaTrackBySourceOrName } from '@/composables/useMediaTrackBySourceOrName';
	import { useMaybeTrackRefContext } from '@/context/track_reference.context';

	export type AudioTrackProps = {
		/** The track to play. Defaults to the track reference from the context. */
		trackRef?: TrackReference;
		/** The volume of a remote track, from `0` to `1`. */
		volume?: number;
		/**
		 * Mutes a remote track while true. The server then stops sending its data. Leave it unset to
		 * keep the subscription as it is.
		 */
		muted?: boolean;
	};

	const props = withDefaults(defineProps<AudioTrackProps>(), {
		trackRef: undefined,
		volume: undefined,
		muted: undefined,
	});

	const emit = defineEmits<{
		subscriptionStatusChanged: [subscribed: boolean];
	}>();

	const contextTrackRef = useMaybeTrackRefContext();
	const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
		const trackRef = props.trackRef ?? contextTrackRef?.value;
		if (!trackRef) {
			throw new Error('AudioTrack needs a trackRef prop or a track reference context.');
		}
		return trackRef;
	});

	const element = useTemplateRef<HTMLAudioElement>('element');

	const { isSubscribed, track, publication, attributes } = useMediaTrackBySourceOrName({
		get observerOptions() {
			return trackReference.value;
		},
		options: { element },
	});

	watch(isSubscribed, (subscribed) => emit('subscriptionStatusChanged', subscribed), {
		immediate: true,
	});

	watch(
		[track, () => props.volume],
		([currentTrack, volume]) => {
			if (currentTrack === undefined || volume === undefined) return;
			if (currentTrack instanceof RemoteAudioTrack) {
				currentTrack.setVolume(volume);
			} else {
				console.warn('AudioTrack: the volume can only be set on a remote audio track.');
			}
		},
		{ immediate: true },
	);

	watch(
		[publication, () => props.muted],
		([pub, muted]) => {
			if (pub === undefined || muted === undefined) return;
			if (pub instanceof RemoteTrackPublication) {
				pub.setEnabled(!muted);
			} else {
				console.warn('AudioTrack: only a remote track can be muted.');
			}
		},
		{ immediate: true },
	);
</script>

<template>
	<audio
		ref="element"
		v-bind="attributes"
	/>
</template>
