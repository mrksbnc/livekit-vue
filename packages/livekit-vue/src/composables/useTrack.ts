import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { Participant, Track } from 'livekit-client';
import { computed, type ComputedRef, type Ref } from 'vue';

import { useEnsureParticipant } from '#/context/participant.context.ts';

import { useTrackRefBySource } from './useTrackRefBySource.ts';

export interface UseTrack {
	readonly trackReference: Ref<TrackReferenceOrPlaceholder>;
	readonly isTrackAvailable: ComputedRef<boolean>;
}

export interface UseTrackProps {
	readonly source: Track.Source;
	readonly participant?: Participant;
}

export function useTrack(props: UseTrackProps): UseTrack {
	const participant = useEnsureParticipant(() => props.participant);

	const { trackReference } = useTrackRefBySource({
		options: {
			get source() {
				return props.source;
			},
			get participant() {
				return participant.value;
			},
		},
	});

	const isTrackAvailable = computed<boolean>(() => {
		const publication = trackReference.value.publication;

		return publication?.track !== undefined && !publication.isMuted;
	});

	const result: UseTrack = {
		trackReference,
		isTrackAvailable,
	};

	return result;
}
