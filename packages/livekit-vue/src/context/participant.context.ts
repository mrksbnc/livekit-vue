import { createInjectionState } from '@vueuse/core';
import type { Participant } from 'livekit-client';
import { shallowRef, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { usePropOrContext } from '#/internal/refs.ts';

import { NoContextDataProvidedError } from './error.ts';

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

/**
 * The participant of `participant`, or else of the context. Pass a getter, such as
 * `() => props.participant`, and the result follows the prop.
 */
export function useEnsureParticipant(
	participant?: MaybeRefOrGetter<Participant | undefined>,
): ParticipantContext {
	if (participant === undefined) {
		return useParticipantContext();
	}

	return usePropOrContext<Participant>(
		participant,
		useMaybeParticipantContext(),
		'Please pass a participant, or call `useProvideParticipantContext` on the appropriate parent component',
	);
}
