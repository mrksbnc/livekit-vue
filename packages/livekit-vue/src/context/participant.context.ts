import { createInjectionState } from '@vueuse/core';
import type { Participant } from 'livekit-client';
import { shallowRef, type ShallowRef } from 'vue';

import { NoContextDataProvidedError } from './error';

export type ParticipantContext = ShallowRef<Participant>;

const [useProvideParticipantContext, useParticipantContextRaw] = createInjectionState(
	(initialValue: Participant): ParticipantContext => {
		return shallowRef(initialValue);
	},
);

export { useParticipantContextRaw, useProvideParticipantContext };

export function useMaybeParticipantContext(): ParticipantContext | undefined {
	return useParticipantContextRaw();
}

export function useParticipantContext(): ParticipantContext {
	const context = useMaybeParticipantContext();

	if (context === undefined) {
		throw new NoContextDataProvidedError(
			'Please call `useProvideParticipantContext` on the appropriate parent component',
		);
	}

	return context;
}

export function useEnsureParticipant(participant?: Participant): ParticipantContext {
	if (participant !== undefined) {
		return shallowRef(participant);
	}

	return useParticipantContext();
}
