import { activeSpeakerObserver, log } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { shallowRef, watchEffect, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseSpeakingParticipants {
	readonly activeSpeakers: ShallowRef<Participant[]>;
}

export function useSpeakingParticipants(): UseSpeakingParticipants {
	const room = useEnsureRoomContext();
	const activeSpeakers = shallowRef<Participant[]>(room.value.activeSpeakers);

	watchEffect((onCleanup) => {
		const subscription = activeSpeakerObserver(room.value).subscribe({
			next: (speakers) => {
				activeSpeakers.value = speakers;
			},
			error: (error: unknown) => {
				log.error('Error in active speaker observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseSpeakingParticipants = {
		activeSpeakers,
	};

	return result;
}
