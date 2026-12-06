<template>
	<video
		ref="element"
		v-bind="attributes"
		muted
		playsinline
		@click="handleClick"
	/>
</template>

<script setup lang="ts">
	import type {
		ParticipantClickEvent,
		TrackReference,
		TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';
	import { refDebounced, useIntersectionObserver } from '@vueuse/core';
	import { RemoteTrackPublication } from 'livekit-client';
	import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue';

	import {
		holdTrack,
		isUnsubscribedByVideo,
		releaseTrack,
		removeVideo,
		subscribeTrack,
		SUBSCRIPTION_KEEP_MILLISECONDS,
	} from '#/components/participant/video-subscription.ts';
	import { useMediaTrackBySourceOrName } from '#/composables/useMediaTrackBySourceOrName.ts';
	import { useMaybeTrackRefContext } from '#/context/track-reference.context.ts';

	export interface VideoTrackProps {
		trackRef?: TrackReference;
		manageSubscription?: boolean;
	}

	const props = withDefaults(defineProps<VideoTrackProps>(), {
		trackRef: undefined,
		manageSubscription: false,
	});

	const emits = defineEmits<{
		trackClick: [event: ParticipantClickEvent];
		subscriptionStatusChanged: [subscribed: boolean];
	}>();

	const contextTrackRef = useMaybeTrackRefContext();
	const element = useTemplateRef<HTMLVideoElement>('element');

	const isIntersecting = shallowRef<boolean | undefined>(undefined);

	const debouncedIntersecting = refDebounced(isIntersecting, SUBSCRIPTION_KEEP_MILLISECONDS);

	/** The name of this video among the videos that show the same publication. */
	const video = Symbol('video');

	const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
		const trackRef = props.trackRef ?? contextTrackRef?.value;

		if (trackRef === undefined) {
			throw new Error('VideoTrack needs a trackRef prop or a track reference context.');
		}

		return trackRef;
	});

	const { isSubscribed, publication, attributes } = useMediaTrackBySourceOrName({
		get observerOptions() {
			return trackReference.value;
		},
		options: { element },
	});

	// Not through `trackReference`, which throws without a track reference.
	const remotePublication = computed<RemoteTrackPublication | undefined>(() => {
		const pub = (props.trackRef ?? contextTrackRef?.value)?.publication;

		return pub instanceof RemoteTrackPublication ? pub : undefined;
	});

	function handleClick(): void {
		emits('trackClick', {
			participant: trackReference.value.participant,
			track: publication.value,
		});
	}

	useIntersectionObserver(element, ([entry]) => {
		isIntersecting.value = entry?.isIntersecting;
	});

	watch(isSubscribed, (subscribed) => emits('subscriptionStatusChanged', subscribed), {
		immediate: true,
	});

	// The videos of one publication decide together about its subscription: another tile can show
	// the same track, at the same time or right after this one is gone.
	watch(
		[remotePublication, () => props.manageSubscription, isIntersecting, debouncedIntersecting],
		([pub, manages, now, settled], previous) => {
			const before = previous?.[0];

			if (before !== undefined && before !== pub) {
				removeVideo(before, video, false);
			}

			if (pub === undefined) {
				return;
			}

			if (manages && now === false && settled === false) {
				releaseTrack(pub, video);

				return;
			}

			holdTrack(pub, video);

			// A video that does not manage the subscription leaves it alone, but for a track that
			// another video unsubscribed: nothing else would subscribe that one again.
			if (manages ? now === true : isUnsubscribedByVideo(pub)) {
				subscribeTrack(pub);
			}
		},
		{ immediate: true },
	);

	onBeforeUnmount(() => {
		if (remotePublication.value !== undefined) {
			removeVideo(remotePublication.value, video, props.manageSubscription);
		}
	});
</script>
