import { encryptionStatusObservable, log } from '@livekit/components-core';
import { LocalParticipant, type Participant, type Room } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureParticipant } from '#/context/participant.context.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseIsEncryptedProps {
	readonly room?: Room;
	readonly participant?: Participant;
}

export interface UseIsEncrypted {
	readonly isEncrypted: Ref<boolean>;
}

function initialEncryption(participant: Participant): boolean {
	if (participant instanceof LocalParticipant) {
		return participant.isE2EEEnabled;
	}

	return participant.isEncrypted;
}

export function useIsEncrypted(props: UseIsEncryptedProps): UseIsEncrypted {
	const room = useEnsureRoomContext(props.room);
	const participant = useEnsureParticipant(() => props.participant);

	const isEncrypted = ref<boolean>(initialEncryption(participant.value));

	const observable = computed<ReturnType<typeof encryptionStatusObservable>>(() => {
		return encryptionStatusObservable(room.value, participant.value);
	});

	watchEffect((onCleanup): void => {
		const subscription = observable.value.subscribe({
			next: (encrypted: boolean): void => {
				isEncrypted.value = encrypted;
			},
			error: (err: unknown): void => {
				log.error('Encryption status observable error:', err);
			},
		});

		onCleanup((): void => {
			subscription.unsubscribe();
		});
	});

	const encryption: UseIsEncrypted = {
		isEncrypted,
	};

	return encryption;
}
