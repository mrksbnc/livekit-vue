import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { ConnectionState, Room, RoomEvent, Track, type Participant } from 'livekit-client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useRaisedHands, type UseRaisedHands } from '#/composables/useRaisedHands.ts';

import { addRemote, lowerHandOf, raiseHandOf } from '../../test/raised-hand.ts';
import { runInScope, stopScopes } from '../../test/scope.ts';

function identities({ raisedHands }: UseRaisedHands): string[] {
	return raisedHands.value.map(({ participant }) => participant.identity);
}

function camera(participant: Participant): TrackReferenceOrPlaceholder {
	return { participant, source: Track.Source.Camera };
}

function screenShare(participant: Participant): TrackReferenceOrPlaceholder {
	return { participant, source: Track.Source.ScreenShare };
}

function order({ sortTracks }: UseRaisedHands, tracks: TrackReferenceOrPlaceholder[]): string[] {
	return sortTracks(tracks).map(({ participant, source }) => `${participant.identity} ${source}`);
}

function setState(room: Room, state: ConnectionState): void {
	Object.assign(room, { state });
	room.emit(RoomEvent.ConnectionStateChanged, state);
}

describe('useRaisedHands', () => {
	afterEach(() => {
		stopScopes();
	});

	it('lists the raised hands, the one that is up longest first', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');
		const bob = addRemote(room, 'bob');
		const cy = addRemote(room, 'cy');
		const { result } = runInScope(() => useRaisedHands({ room }));

		raiseHandOf(room, ada, 30);
		raiseHandOf(room, bob, 10);
		raiseHandOf(room, cy, 20);

		expect(identities(result)).toEqual(['bob', 'cy', 'ada']);

		lowerHandOf(room, cy);

		expect(identities(result)).toEqual(['bob', 'ada']);
	});

	it('orders two hands of the same time by the identity', () => {
		const room = new Room();
		const { result } = runInScope(() => useRaisedHands({ room }));

		raiseHandOf(room, addRemote(room, 'zoe'), 10);
		raiseHandOf(room, addRemote(room, 'ada'), 10);

		expect(identities(result)).toEqual(['ada', 'zoe']);
	});

	it('lists the hands that were up before', () => {
		const room = new Room();

		raiseHandOf(room, addRemote(room, 'ada'), 10);

		const onRaise = vi.fn();
		const { result } = runInScope(() => useRaisedHands({ room, onRaise }));

		expect(identities(result)).toEqual(['ada']);
		expect(onRaise).not.toHaveBeenCalled();
	});

	it('follows the participants who join and leave', () => {
		const room = new Room();
		const onRaise = vi.fn();
		const { result } = runInScope(() => useRaisedHands({ room, onRaise }));
		const ada = addRemote(room, 'ada');

		Object.assign(ada, { _attributes: { 'vlk.raised_hand': '10' } });
		room.emit(RoomEvent.ParticipantConnected, ada);

		expect(identities(result)).toEqual(['ada']);
		expect(onRaise).not.toHaveBeenCalled();

		room.remoteParticipants.delete('ada');
		room.emit(RoomEvent.ParticipantDisconnected, ada);

		expect(identities(result)).toEqual([]);
	});

	it('lists the local participant only while they are in the room', () => {
		const room = new Room();
		const { result } = runInScope(() => useRaisedHands({ room }));

		Object.assign(room.localParticipant, { identity: 'me' });
		raiseHandOf(room, room.localParticipant, 10);

		expect(identities(result)).toEqual([]);

		setState(room, ConnectionState.Connecting);

		expect(identities(result)).toEqual([]);

		setState(room, ConnectionState.Connected);

		expect(identities(result)).toEqual(['me']);

		setState(room, ConnectionState.Reconnecting);

		expect(identities(result)).toEqual(['me']);

		setState(room, ConnectionState.Disconnected);

		expect(identities(result)).toEqual([]);
	});

	it('calls back when a remote participant raises a hand', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');
		const onRaise = vi.fn();

		setState(room, ConnectionState.Connected);
		runInScope(() => useRaisedHands({ room, onRaise }));

		raiseHandOf(room, ada, 10);

		expect(onRaise).toHaveBeenCalledExactlyOnceWith({ participant: ada, raisedAt: 10 });

		raiseHandOf(room, ada, 20);
		raiseHandOf(room, room.localParticipant, 30);

		expect(onRaise).toHaveBeenCalledOnce();

		lowerHandOf(room, ada);
		raiseHandOf(room, ada, 40);

		expect(onRaise).toHaveBeenCalledTimes(2);
	});

	it('sorts the raised hands after the local camera, the screen shares and the speakers', () => {
		const room = new Room();
		const [ada, bob, cy, dan] = ['ada', 'bob', 'cy', 'dan'].map((name) => addRemote(room, name));
		const { result } = runInScope(() => useRaisedHands({ room }));

		Object.assign(room.localParticipant, { identity: 'me' });
		cy!.isSpeaking = true;

		const tracks = [
			camera(ada!),
			camera(bob!),
			camera(cy!),
			camera(dan!),
			screenShare(dan!),
			camera(room.localParticipant),
		];

		expect(order(result, tracks)).toEqual([
			'me camera',
			'dan screen_share',
			'cy camera',
			'ada camera',
			'bob camera',
			'dan camera',
		]);

		raiseHandOf(room, dan!, 10);
		raiseHandOf(room, bob!, 20);
		raiseHandOf(room, cy!, 30);

		expect(order(result, tracks)).toEqual([
			'me camera',
			'dan screen_share',
			'cy camera',
			'dan camera',
			'bob camera',
			'ada camera',
		]);

		cy!.isSpeaking = false;

		expect(order(result, tracks)).toEqual([
			'me camera',
			'dan screen_share',
			'dan camera',
			'bob camera',
			'cy camera',
			'ada camera',
		]);
	});

	it('does not move a track that is not a camera', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');
		const bob = addRemote(room, 'bob');
		const { result } = runInScope(() => useRaisedHands({ room }));

		raiseHandOf(room, bob, 10);

		expect(
			order(result, [
				{ participant: bob, source: Track.Source.Microphone },
				camera(ada),
				camera(bob),
			]),
		).toEqual(['bob camera', 'ada camera', 'bob microphone']);
	});

	it('keeps the same list when another attribute changes', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');

		raiseHandOf(room, ada, 10);

		const { result } = runInScope(() => useRaisedHands({ room }));
		const before = result.raisedHands.value;

		room.emit(RoomEvent.ParticipantAttributesChanged, { team: 'blue' }, ada);

		expect(result.raisedHands.value).toBe(before);
	});
});
