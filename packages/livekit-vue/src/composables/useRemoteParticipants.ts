import { connectedParticipantsObserver, log } from '@livekit/components-core';
import type { RemoteParticipant, Room, RoomEvent } from 'livekit-client';
import { shallowRef, watchEffect, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseRemoteParticipantsProps {
	readonly updateOnlyOn?: RoomEvent[];
	readonly room?: Room;
}

export interface UseRemoteParticipants {
	readonly participants: ShallowRef<RemoteParticipant[]>;
}

export function useRemoteParticipants(
	props: UseRemoteParticipantsProps = {},
): UseRemoteParticipants {
	const room = useEnsureRoomContext(props.room);
	const participants = shallowRef<RemoteParticipant[]>([]);

	watchEffect((onCleanup) => {
		const subscription = connectedParticipantsObserver(room.value, {
			additionalRoomEvents: props.updateOnlyOn,
		}).subscribe({
			next: (participantList) => {
				participants.value = participantList;
			},
			error: (error: unknown) => {
				log.error('Error in remote participants observer:', error);
				participants.value = [];
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseRemoteParticipants = {
		participants,
	};

	return result;
}
