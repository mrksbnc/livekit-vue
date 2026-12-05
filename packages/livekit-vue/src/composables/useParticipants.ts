import type { LocalParticipant, RemoteParticipant, Room, RoomEvent } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

import { useLocalParticipant } from './useLocalParticipant.ts';
import { useRemoteParticipants } from './useRemoteParticipants.ts';

export interface UseParticipantsProps {
	readonly updateOnlyOn?: RoomEvent[];
	readonly room?: Room;
}

export type MixedParticipantArray = (RemoteParticipant | LocalParticipant)[];

export interface UseParticipants {
	readonly participants: ComputedRef<MixedParticipantArray>;
}

export function useParticipants(props: UseParticipantsProps = {}): UseParticipants {
	const { participants: remoteParticipants } = useRemoteParticipants({
		updateOnlyOn: props.updateOnlyOn,
		room: props.room,
	});

	const { localParticipant } = useLocalParticipant({
		room: props.room,
	});

	const participants = computed<MixedParticipantArray>(() => {
		if (localParticipant.value === undefined) {
			return [...remoteParticipants.value];
		}

		return [localParticipant.value, ...remoteParticipants.value];
	});

	const result: UseParticipants = {
		participants,
	};

	return result;
}
