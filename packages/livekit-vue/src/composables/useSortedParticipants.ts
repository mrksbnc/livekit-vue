import { sortParticipants } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { computed, shallowRef, toValue, watch, type ComputedRef, type MaybeRefOrGetter } from 'vue';

import { useSpeakingParticipants } from './useSpeakingParticipants.ts';

export interface UseSortedParticipants {
	readonly sortedParticipants: ComputedRef<Participant[]>;
}

export interface UseSortedParticipantsProps {
	readonly participants: MaybeRefOrGetter<Participant[]>;
}

export function useSortedParticipants(props: UseSortedParticipantsProps): UseSortedParticipants {
	const { activeSpeakers } = useSpeakingParticipants();
	const sorted = shallowRef<Participant[]>([]);

	watch(
		[activeSpeakers, () => [...toValue(props.participants)]],
		([, participants]) => {
			sorted.value = sortParticipants(participants);
		},
		{ immediate: true, flush: 'sync' },
	);

	const sortedParticipants = computed<Participant[]>(() => {
		return sorted.value;
	});

	const result: UseSortedParticipants = {
		sortedParticipants,
	};

	return result;
}
