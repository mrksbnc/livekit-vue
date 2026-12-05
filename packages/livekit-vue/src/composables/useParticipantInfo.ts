import { log, participantInfoObserver } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useMaybeParticipantContext } from '#/context/index.ts';

export interface UseParticipantInfoProps {
	readonly participant?: Participant;
}

export interface ParticipantInfo {
	readonly name: string | undefined;
	readonly identity: string;
	readonly metadata: string | undefined;
}

export interface UseParticipantInfo {
	readonly info: Ref<ParticipantInfo | undefined>;
}

function getParticipantInfo(participant: Participant | undefined): ParticipantInfo | undefined {
	if (participant === undefined) {
		return undefined;
	}

	const info: ParticipantInfo = {
		name: participant.name,
		identity: participant.identity,
		metadata: participant.metadata,
	};

	return info;
}

export function useParticipantInfo(props: UseParticipantInfoProps = {}): UseParticipantInfo {
	const contextParticipant = useMaybeParticipantContext();
	const participant = computed<Participant | undefined>(() => {
		return props.participant ?? contextParticipant?.value;
	});

	const info = ref<ParticipantInfo | undefined>(getParticipantInfo(participant.value));

	watchEffect((onCleanup) => {
		const current = participant.value;

		info.value = getParticipantInfo(current);

		if (current === undefined) {
			return;
		}

		const observer = participantInfoObserver(current);

		if (observer === undefined) {
			return;
		}

		const subscription = observer.subscribe({
			next: (newInfo) => {
				info.value = newInfo;
			},
			error: (error: unknown) => {
				log.error('Error in participant info observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseParticipantInfo = {
		info,
	};

	return result;
}
