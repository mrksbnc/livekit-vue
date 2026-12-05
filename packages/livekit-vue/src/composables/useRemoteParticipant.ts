import {
	connectedParticipantObserver,
	log,
	participantByIdentifierObserver,
	type ParticipantIdentifier,
} from '@livekit/components-core';
import type { ParticipantEvent, RemoteParticipant } from 'livekit-client';
import { computed, shallowRef, watchEffect, type Ref } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseRemoteParticipantOptions {
	readonly updateOnlyOn?: ParticipantEvent[];
}

export interface UseRemoteParticipantProps {
	readonly identityOrIdentifier: string | ParticipantIdentifier;
	readonly options: UseRemoteParticipantOptions;
}

export interface UseRemoteParticipant {
	readonly participant: Ref<RemoteParticipant | undefined>;
}

export function useRemoteParticipant(props: UseRemoteParticipantProps): UseRemoteParticipant {
	const room = useEnsureRoomContext();
	const participant = shallowRef<RemoteParticipant | undefined>(undefined);

	const observable = computed<ReturnType<typeof connectedParticipantObserver>>(() => {
		const additionalEvents = props.options.updateOnlyOn ?? [];

		return typeof props.identityOrIdentifier === 'string'
			? connectedParticipantObserver(room.value, props.identityOrIdentifier, {
					additionalEvents,
				})
			: participantByIdentifierObserver(room.value, props.identityOrIdentifier, {
					additionalEvents,
				});
	});

	watchEffect((onCleanup) => {
		const subscription = observable.value.subscribe({
			next: (remoteParticipant) => {
				participant.value = remoteParticipant;
			},
			error: (error: unknown) => {
				log.error('Error in remote participant observer:', error);
				participant.value = undefined;
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseRemoteParticipant = {
		participant,
	};

	return result;
}
