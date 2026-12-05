import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import type { Ref } from 'vue';

import { useEnsureParticipant } from '#/context/participant.context.ts';

import { useTrackRefBySourceOrName } from './useTrackRefBySourceOrName.ts';

export interface UseTrackByName {
	readonly trackReference: Ref<TrackReferenceOrPlaceholder>;
}

export interface UseTrackByNameProps {
	readonly name: string;
	readonly participant?: Participant;
}

export function useTrackByName(props: UseTrackByNameProps): UseTrackByName {
	const participant = useEnsureParticipant(() => props.participant);

	const { trackReference } = useTrackRefBySourceOrName({
		get name() {
			return props.name;
		},
		get participant() {
			return participant.value;
		},
	});

	const result: UseTrackByName = {
		trackReference,
	};

	return result;
}
