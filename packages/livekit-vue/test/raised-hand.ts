import {
	ParticipantEvent,
	RemoteParticipant,
	RoomEvent,
	type LocalParticipant,
	type Room,
} from 'livekit-client';
import { vi, type Mock } from 'vitest';

import { RAISED_HAND_ATTRIBUTE } from '#/composables/useRaisedHand.ts';

type SetAttributes = (attributes: Record<string, string>) => Promise<void>;

/** Changes the attributes of a participant, as an update of the server does. */
export function updateAttributes(
	room: Room,
	participant: LocalParticipant | RemoteParticipant,
	attributes: Record<string, string>,
): void {
	Object.assign(participant, { _attributes: { ...participant.attributes, ...attributes } });
	participant.emit(ParticipantEvent.AttributesChanged, attributes);
	room.emit(RoomEvent.ParticipantAttributesChanged, attributes, participant);
}

export function raiseHandOf(
	room: Room,
	participant: LocalParticipant | RemoteParticipant,
	raisedAt: number,
): void {
	updateAttributes(room, participant, { [RAISED_HAND_ATTRIBUTE]: `${raisedAt}` });
}

export function lowerHandOf(room: Room, participant: LocalParticipant | RemoteParticipant): void {
	updateAttributes(room, participant, { [RAISED_HAND_ATTRIBUTE]: '' });
}

export function addRemote(room: Room, identity: string, name = ''): RemoteParticipant {
	const participant = new RemoteParticipant(room.engine.client, `PA_${identity}`, identity, name);

	room.remoteParticipants.set(identity, participant);

	return participant;
}

/** Lets the local participant raise a hand, and updates the attributes after the answer. */
export function allowRaisedHand(
	room: Room,
	answer: Promise<void> = Promise.resolve(),
): Mock<SetAttributes> {
	const setAttributes = vi.fn<SetAttributes>(async (attributes) => {
		await answer;
		updateAttributes(room, room.localParticipant, attributes);
	});

	Object.assign(room.localParticipant, {
		setAttributes,
		permissions: {
			canPublish: true,
			canPublishData: true,
			canPublishSources: [],
			canUpdateMetadata: true,
		},
	});

	return setAttributes;
}
