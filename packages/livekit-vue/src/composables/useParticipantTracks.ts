import { log, participantTracksObservable, type TrackReference } from '@livekit/components-core';
import type { Participant, Track } from 'livekit-client';
import { computed, shallowRef, watchEffect, type ShallowRef } from 'vue';

import { useMaybeParticipantContext } from '#/context/participant.context.ts';
import { useMaybeRoomContext } from '#/context/room.context.ts';

export interface UseParticipantTracksProps {
	readonly sources: Track.Source[];
	readonly participantIdentity?: string;
	readonly participant?: Participant;
}

export interface UseParticipantTracks {
	readonly trackReferences: ShallowRef<TrackReference[]>;
}

export function useParticipantTracks(props: UseParticipantTracksProps): UseParticipantTracks {
	const room = useMaybeRoomContext();
	const participantContext = useMaybeParticipantContext();
	const trackReferences = shallowRef<TrackReference[]>([]);

	const participant = computed<Participant | undefined>(() => {
		if (props.participant !== undefined) {
			return props.participant;
		}

		if (
			props.participantIdentity !== undefined &&
			props.participantIdentity !== '' &&
			room !== undefined
		) {
			return room.value.getParticipantByIdentity(props.participantIdentity);
		}

		return participantContext?.value;
	});

	watchEffect((onCleanup) => {
		if (participant.value === undefined) {
			trackReferences.value = [];

			return;
		}

		const subscription = participantTracksObservable(participant.value, {
			sources: props.sources,
		}).subscribe({
			next: (tracks) => {
				trackReferences.value = tracks;
			},
			error: (error: unknown) => {
				log.error('Error in participant tracks observable:', error);
				trackReferences.value = [];
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseParticipantTracks = {
		trackReferences,
	};

	return result;
}
