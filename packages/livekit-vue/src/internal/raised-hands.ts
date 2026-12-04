import { ParticipantEvent, type Participant, type Room } from 'livekit-client';
import { shallowRef, watchEffect, type ShallowRef } from 'vue';

/** The participant attribute that holds when the hand was raised, in milliseconds. */
export const RAISED_HAND_ATTRIBUTE = 'vlk.raised_hand';

const RAISED_AT = /^[1-9]\d{0,15}$/u;

/** When the participant raised their hand, in milliseconds, or `undefined` with a lowered hand. */
export function raisedHandAt(participant: Participant): number | undefined {
	const value = participant.attributes[RAISED_HAND_ATTRIBUTE];

	if (value === undefined || !RAISED_AT.test(value)) {
		return undefined;
	}

	const raisedAt = Number(value);

	return Number.isSafeInteger(raisedAt) ? raisedAt : undefined;
}

/**
 * The time to raise a hand at now. It is after every hand that is up, so that the order is the
 * same for everyone, also when the clocks of the participants differ.
 */
export function nextRaisedHandAt(room: Room): number {
	const raised = [...room.remoteParticipants.values()].map(
		(participant) => raisedHandAt(participant) ?? 0,
	);

	return Math.min(Math.max(Date.now(), ...raised.map((at) => at + 1)), Number.MAX_SAFE_INTEGER);
}

export function useRaisedHandAtOf(participant: () => Participant): ShallowRef<number | undefined> {
	const raisedAt = shallowRef<number | undefined>(undefined);

	watchEffect((onCleanup) => {
		const current = participant();

		function update(): void {
			raisedAt.value = raisedHandAt(current);
		}

		update();
		current.on(ParticipantEvent.AttributesChanged, update);

		onCleanup(() => {
			current.off(ParticipantEvent.AttributesChanged, update);
		});
	});

	return raisedAt;
}
