import { ConnectionState, RoomEvent, type Participant, type Room } from 'livekit-client';
import { shallowRef, watch, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '@/context/room.context';
import { raisedHandAt } from '@/internal/raised-hands';

import { useEvents } from './useEvents';

export interface RaisedHand {
	readonly participant: Participant;
	/** When the hand was raised, in milliseconds. */
	readonly raisedAt: number;
}

export interface UseRaisedHandsProps {
	readonly room?: Room;
	/**
	 * Called when a remote participant raises a hand, and not for a hand that was already up when
	 * you or they joined.
	 */
	readonly onRaise?: (hand: RaisedHand) => void;
}

export interface UseRaisedHands {
	/** The raised hands, the one that is up longest first. */
	readonly raisedHands: Readonly<ShallowRef<readonly RaisedHand[]>>;
}

function participantsIn(room: Room): Participant[] {
	const isInRoom =
		room.state !== ConnectionState.Disconnected && room.state !== ConnectionState.Connecting;

	return isInRoom
		? [room.localParticipant, ...room.remoteParticipants.values()]
		: [...room.remoteParticipants.values()];
}

function compareHands(a: RaisedHand, b: RaisedHand): number {
	if (a.raisedAt !== b.raisedAt) {
		return a.raisedAt - b.raisedAt;
	}

	return a.participant.identity < b.participant.identity ? -1 : 1;
}

function isSameHand(a: RaisedHand, b: RaisedHand | undefined): boolean {
	return a.participant === b?.participant && a.raisedAt === b.raisedAt;
}

/** Everyone in the room who has a raised hand, with the local participant. */
export function useRaisedHands(props: UseRaisedHandsProps = {}): UseRaisedHands {
	const room = useEnsureRoomContext(props.room);
	const raisedHands = shallowRef<readonly RaisedHand[]>([]);

	function update(): void {
		const hands: RaisedHand[] = [];

		for (const participant of participantsIn(room.value)) {
			const raisedAt = raisedHandAt(participant);

			if (raisedAt !== undefined) {
				hands.push({ participant, raisedAt });
			}
		}

		hands.sort(compareHands);

		const previous = raisedHands.value;

		if (
			hands.length !== previous.length ||
			hands.some((hand, index) => !isSameHand(hand, previous[index]))
		) {
			raisedHands.value = hands;
		}
	}

	function hasRaisedHand(participant: Participant): boolean {
		return raisedHands.value.some((hand) => hand.participant === participant);
	}

	useEvents(room, RoomEvent.ParticipantAttributesChanged, (_changed, participant) => {
		const wasRaised = hasRaisedHand(participant);

		update();

		const raisedAt = raisedHandAt(participant);

		if (!wasRaised && raisedAt !== undefined && !participant.isLocal) {
			props.onRaise?.({ participant, raisedAt });
		}
	});
	useEvents(room, RoomEvent.ParticipantConnected, update);
	useEvents(room, RoomEvent.ParticipantDisconnected, update);
	useEvents(room, RoomEvent.ConnectionStateChanged, update);

	watch(room, update, { immediate: true });

	const result: UseRaisedHands = {
		raisedHands,
	};

	return result;
}
