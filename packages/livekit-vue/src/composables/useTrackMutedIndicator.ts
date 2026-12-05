import {
	log,
	setupTrackMutedIndicator,
	type TrackReferenceOrPlaceholder,
} from '@livekit/components-core';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureTrackRef } from '#/context/track-reference.context.ts';

export interface UseTrackMutedIndicator {
	readonly isMuted: Ref<boolean>;
}

export interface UseTrackMutedIndicatorProps {
	readonly trackRef: TrackReferenceOrPlaceholder;
}

function getInitialMuted(trackReference: TrackReferenceOrPlaceholder): boolean {
	if (trackReference.publication?.isMuted === true) {
		return true;
	}

	return trackReference.participant.getTrackPublication(trackReference.source)?.isMuted === true;
}

export function useTrackMutedIndicator(props: UseTrackMutedIndicatorProps): UseTrackMutedIndicator {
	const trackReference = useEnsureTrackRef(() => props.trackRef);

	const isMuted = ref<boolean>(getInitialMuted(trackReference.value));

	const mutedIndicator = computed<ReturnType<typeof setupTrackMutedIndicator>>(() => {
		return setupTrackMutedIndicator(trackReference.value);
	});

	watchEffect((onCleanup) => {
		const subscription = mutedIndicator.value.mediaMutedObserver.subscribe({
			next: (muted) => {
				isMuted.value = muted;
			},
			error: (error: unknown) => {
				log.error('Error in media muted observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseTrackMutedIndicator = {
		isMuted,
	};

	return result;
}
