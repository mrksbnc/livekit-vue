import {
	log,
	mutedObserver,
	type TrackReference,
	type TrackReferenceOrPlaceholder,
	type TrackReferencePlaceholder,
} from '@livekit/components-core';
import type { Participant, Track } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureParticipant } from '@/context/participant.context';

export interface UseIsMutedProps {
	readonly participant?: Participant;
	readonly sourceOrTrackRef: TrackReferenceOrPlaceholder | Track.Source;
}

export interface UseIsMuted {
	readonly isMuted: Ref<boolean>;
}

export function useIsMuted(props: UseIsMutedProps): UseIsMuted {
	const passedParticipant =
		typeof props.sourceOrTrackRef === 'string'
			? props.participant
			: props.sourceOrTrackRef.participant;

	const p = useEnsureParticipant(passedParticipant);

	const trackReference = computed<TrackReference | TrackReferencePlaceholder>(() => {
		return typeof props.sourceOrTrackRef === 'string'
			? { participant: p.value, source: props.sourceOrTrackRef }
			: props.sourceOrTrackRef;
	});

	const isMuted = ref<boolean>(
		trackReference.value.publication?.isMuted === true ||
			p.value.getTrackPublication(trackReference.value.source)?.isMuted === true,
	);

	const observable = computed<ReturnType<typeof mutedObserver>>(() => {
		return mutedObserver(trackReference.value);
	});

	watchEffect((onCleanup): void => {
		const subscription = observable.value.subscribe({
			next: (muted: boolean): void => {
				isMuted.value = muted;
			},
			error: (err: unknown): void => {
				log.error('Muted state observer error:', err);
			},
		});

		onCleanup((): void => {
			subscription.unsubscribe();
		});
	});

	const muted: UseIsMuted = {
		isMuted,
	};

	return muted;
}
