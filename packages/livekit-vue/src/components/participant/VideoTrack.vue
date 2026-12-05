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

	const debouncedIntersecting = refDebounced(isIntersecting, 3000);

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

	function remotePublication(): RemoteTrackPublication | undefined {
		const pub = trackReference.value.publication;

		return pub instanceof RemoteTrackPublication ? pub : undefined;
	}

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

	watch([isIntersecting, debouncedIntersecting], ([now, settled]) => {
		const pub = remotePublication();

		if (!props.manageSubscription || pub === undefined) {
			return;
		}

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
</script>
