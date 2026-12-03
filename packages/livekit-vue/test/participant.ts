import { Participant } from 'livekit-client';

/**
 * A participant with a fixed join time. Without server info, `joinedAt` is the current time on
 * each read, so the order of two participants changes between two reads.
 */
export function createParticipant(index: number): Participant {
	const participant = new Participant(`PA_${index}`, `user-${index}`);

	Object.defineProperty(participant, 'joinedAt', { value: new Date(index) });

	return participant;
}
