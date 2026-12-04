import { ParticipantEvent, type Participant, type Room } from 'livekit-client';

import { RAISED_HAND_ATTRIBUTE } from '@mrksbnc/livekit-vue';

function setAttributes(participant: Participant, attributes: Record<string, string>): void {
	Object.assign(participant, { _attributes: { ...participant.attributes, ...attributes } });
	participant.emit(ParticipantEvent.AttributesChanged, attributes);
}

export function setRaisedHand(participant: Participant, isRaised: boolean): void {
	setAttributes(participant, { [RAISED_HAND_ATTRIBUTE]: isRaised ? `${Date.now()}` : '' });
}

/** Accepts the attributes of the local participant, because a simulated room has no server. */
export function acceptAttributes({ localParticipant }: Room): void {
	Object.assign(localParticipant, {
		setAttributes: async (attributes: Record<string, string>) => {
			await Promise.resolve();
			setAttributes(localParticipant, attributes);
		},
	});
}

/** Raises the hands of the remote participants at these positions, the first one first. */
export function raiseHands(room: Room, positions: readonly number[]): void {
	const participants = [...room.remoteParticipants.values()];
	const start = Date.now();

	for (const [order, position] of positions.entries()) {
		const participant = participants[position];

		if (participant !== undefined) {
			setAttributes(participant, { [RAISED_HAND_ATTRIBUTE]: `${start + order}` });
		}
	}
}
