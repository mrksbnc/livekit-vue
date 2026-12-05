import type { Participant } from 'livekit-client';
import { computed, type ComputedRef, type ShallowRef } from 'vue';

import { NoContextDataProvidedError } from '#/context/error.ts';
import { useMaybeParticipantContext } from '#/context/participant.context.ts';
import { useRaisedHandAtOf } from '#/internal/raised-hands.ts';

export { RAISED_HAND_ATTRIBUTE } from '#/internal/raised-hands.ts';

export interface UseRaisedHandProps {
	/** The participant to watch. Default: the one of the participant context. */
	readonly participant?: Participant;
}

export interface UseRaisedHand {
	readonly isRaised: ComputedRef<boolean>;
	/** When the hand was raised, in milliseconds. `undefined` while it is lowered. */
	readonly raisedAt: Readonly<ShallowRef<number | undefined>>;
}

/** Whether one participant has a raised hand. */
export function useRaisedHand(props: UseRaisedHandProps = {}): UseRaisedHand {
	const context = useMaybeParticipantContext();

	const raisedAt = useRaisedHandAtOf(() => {
		const participant = props.participant ?? context?.value;

		if (participant === undefined) {
			throw new NoContextDataProvidedError(
				'`useRaisedHand` needs a participant or a participant context.',
			);
		}

		return participant;
	});

	const isRaised = computed<boolean>(() => {
		return raisedAt.value !== undefined;
	});

	const result: UseRaisedHand = {
		isRaised,
		raisedAt,
	};

	return result;
}
