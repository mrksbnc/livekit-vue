<script setup lang="ts">
	import type {
		ParticipantClickEvent,
		TrackReference,
		TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';
	import { refDebounced, useIntersectionObserver } from '@vueuse/core';
	import { RemoteTrackPublication } from 'livekit-client';
	import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue';

	import { useMediaTrackBySourceOrName } from '@/composables/useMediaTrackBySourceOrName';
	import { useMaybeTrackRefContext } from '@/context/track_reference.context';

	export type VideoTrackProps = {
		/** The track to show. Defaults to the track reference from the context. */
		trackRef?: TrackReference;
		/**
		 * Subscribes to a remote track only while the element is on screen. The track unsubscribes
		 * after it has been off screen for three seconds.
		 */
		manageSubscription?: boolean;
	};

	const props = withDefaults(defineProps<VideoTrackProps>(), {
		trackRef: undefined,
		manageSubscription: false,
	});

	const emit = defineEmits<{
		trackClick: [event: ParticipantClickEvent];
		subscriptionStatusChanged: [subscribed: boolean];
	}>();

	const contextTrackRef = useMaybeTrackRefContext();
	const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
		const trackRef = props.trackRef ?? contextTrackRef?.value;
		if (!trackRef) {
			throw new Error('VideoTrack needs a trackRef prop or a track reference context.');
		}
		return trackRef;
	});

	const element = useTemplateRef<HTMLVideoElement>('element');

	const { isSubscribed, publication, attributes } = useMediaTrackBySourceOrName({
		get observerOptions() {
			return trackReference.value;
		},
		options: { element },
	});

	watch(isSubscribed, (subscribed) => emit('subscriptionStatusChanged', subscribed), {
		immediate: true,
	});

	const isIntersecting = shallowRef<boolean | undefined>(undefined);
	useIntersectionObserver(element, ([entry]) => {
		isIntersecting.value = entry?.isIntersecting;
	});
	const debouncedIntersecting = refDebounced(isIntersecting, 3000);

	function remotePublication(): RemoteTrackPublication | undefined {
		const pub = trackReference.value.publication;
		return pub instanceof RemoteTrackPublication ? pub : undefined;
	}

	watch([isIntersecting, debouncedIntersecting], ([now, settled]) => {
		const pub = remotePublication();
		if (!props.manageSubscription || !pub) return;
		if (now === true) {
			pub.setSubscribed(true);
		} else if (now === false && settled === false) {
			pub.setSubscribed(false);
		}
	});

	onBeforeUnmount(() => {
		if (props.manageSubscription) {
			remotePublication()?.setSubscribed(false);
		}
	});

	function handleClick(): void {
		emit('trackClick', {
			participant: trackReference.value.participant,
			track: publication.value,
		});
	}
</script>

<template>
	<video
		ref="element"
		v-bind="attributes"
		muted
		playsinline
		@click="handleClick"
	/>
</template>
