import type { TrackReferenceOrPlaceholder, TrackSourceWithOptions } from '@livekit/components-core';
import {
	ConnectionState,
	Room,
	RoomEvent,
	Track,
	type Participant,
	type TrackPublication,
} from 'livekit-client';
import { describe, expect, it } from 'vitest';

import { requiredPlaceholders, useTracks } from '#/composables/useTracks.ts';

import { addRemote } from '../../test/raised-hand.ts';
import { runInScope } from '../../test/scope.ts';

const { Camera, Microphone, ScreenShare } = Track.Source;

const CAMERA_WITH_PLACEHOLDER: TrackSourceWithOptions[] = [
	{ source: Camera, withPlaceholder: true },
	{ source: ScreenShare, withPlaceholder: false },
];

/** A room whose local participant has the identity `me`. */
function createRoom(): Room {
	const room = new Room();

	room.localParticipant.identity = 'me';

	return room;
}

/** The participant publishes a track of the source. Only a subscribed publication has a track. */
function publish(
	participant: Participant,
	source: Track.Source,
	isSubscribed: boolean,
): TrackPublication {
	const publication = {
		source,
		trackSid: `TR_${participant.identity}_${source}`,
		track: isSubscribed ? { source } : undefined,
	} as unknown as TrackPublication;

	participant.trackPublications.set(publication.trackSid, publication);

	return publication;
}

/** The room says that something changed, so the list of the tracks is read again. */
function update(room: Room): void {
	room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Connected);
}

function names(references: TrackReferenceOrPlaceholder[]): string[] {
	return references.map(({ participant, source, publication }) => {
		return `${participant.identity} ${source}${publication === undefined ? ' placeholder' : ''}`;
	});
}

describe('requiredPlaceholders', () => {
	it('needs no placeholder for sources without options', () => {
		const room = createRoom();

		const needed = requiredPlaceholders({
			sources: [Camera, ScreenShare],
			participants: [room.localParticipant, addRemote(room, 'ada')],
		});

		expect(needed.size).toBe(0);
	});

	it('names the sources that a participant has no subscribed track for', () => {
		const room = createRoom();
		const ada = addRemote(room, 'ada');
		const bo = addRemote(room, 'bo');
		publish(ada, Camera, true);
		publish(ada, ScreenShare, false);
		publish(bo, Camera, true);
		publish(bo, ScreenShare, true);
		publish(bo, Microphone, false);

		const needed = requiredPlaceholders({
			sources: [
				{ source: Camera, withPlaceholder: true },
				{ source: ScreenShare, withPlaceholder: true },
				{ source: Microphone, withPlaceholder: false },
			],
			participants: [room.localParticipant, ada, bo],
		});

		expect(Array.from(needed)).toEqual([
			['me', [Camera, ScreenShare]],
			['ada', [ScreenShare]],
		]);
	});

	it('needs no placeholder when no source asks for one', () => {
		const room = createRoom();

		const needed = requiredPlaceholders({
			sources: [{ source: Camera, withPlaceholder: false }],
			participants: [room.localParticipant],
		});

		expect(needed.size).toBe(0);
	});
});

describe('useTracks', () => {
	it('has the subscribed tracks of its sources, of the local participant first', () => {
		const room = createRoom();
		const ada = addRemote(room, 'ada');
		const cameraOfAda = publish(ada, Camera, true);
		publish(ada, Microphone, true);
		publish(ada, ScreenShare, false);
		publish(room.localParticipant, ScreenShare, true);

		const { result } = runInScope(() => useTracks([Camera, ScreenShare], { room }));

		expect(names(result.trackReferences.value)).toEqual(['me screen_share', 'ada camera']);
		expect(result.trackReferences.value[1]).toEqual({
			participant: ada,
			publication: cameraOfAda,
			source: Camera,
		});
	});

	it('has also the tracks that are published and not subscribed, on request', () => {
		const room = createRoom();
		const ada = addRemote(room, 'ada');
		publish(ada, Camera, false);
		publish(ada, ScreenShare, true);

		const { result } = runInScope(() => {
			return useTracks([Camera, ScreenShare], { room, onlySubscribed: false });
		});

		expect(names(result.trackReferences.value)).toEqual(['ada camera', 'ada screen_share']);
	});

	it('has the tracks of every source by default', () => {
		const room = createRoom();
		const ada = addRemote(room, 'ada');
		publish(ada, Track.Source.Unknown, true);
		publish(ada, Track.Source.ScreenShareAudio, true);
		publish(ada, Microphone, true);

		const { result } = runInScope(() => useTracks(undefined, { room }));

		expect(names(result.trackReferences.value)).toEqual([
			'ada microphone',
			'ada screen_share_audio',
			'ada unknown',
		]);
	});

	it('follows the participants that join, publish and leave', () => {
		const room = createRoom();
		const { result } = runInScope(() => useTracks([Camera], { room }));
		expect(result.trackReferences.value).toEqual([]);

		const ada = addRemote(room, 'ada');
		room.emit(RoomEvent.ParticipantConnected, ada);
		expect(result.trackReferences.value).toEqual([]);

		publish(ada, Camera, true);
		update(room);
		expect(names(result.trackReferences.value)).toEqual(['ada camera']);

		room.remoteParticipants.delete('ada');
		room.emit(RoomEvent.ParticipantDisconnected, ada);
		expect(result.trackReferences.value).toEqual([]);
	});

	it('reads the tracks again on the events of its options, and always on a new connection state', () => {
		const room = createRoom();
		const ada = addRemote(room, 'ada');
		const byDefault = runInScope(() => useTracks([Camera], { room })).result;
		const onRequest = runInScope(() => useTracks([Camera], { room, updateOnlyOn: [] })).result;
		publish(ada, Camera, true);

		room.emit(RoomEvent.ActiveSpeakersChanged, [ada]);

		expect(names(byDefault.trackReferences.value)).toEqual(['ada camera']);
		expect(onRequest.trackReferences.value).toEqual([]);

		update(room);

		expect(names(onRequest.trackReferences.value)).toEqual(['ada camera']);
	});

	it('stops following the room when its scope ends', () => {
		const room = createRoom();
		const { result, scope } = runInScope(() => useTracks([Camera], { room }));

		scope.stop();
		publish(addRemote(room, 'ada'), Camera, true);
		update(room);

		expect(result.trackReferences.value).toEqual([]);
	});

	describe('with a source that has a placeholder', () => {
		it('has a placeholder for each participant without that track, after the tracks', () => {
			const room = createRoom();
			const ada = addRemote(room, 'ada');
			const bo = addRemote(room, 'bo');
			addRemote(room, 'cy');
			publish(ada, Camera, true);
			publish(ada, ScreenShare, true);
			publish(bo, ScreenShare, true);

			const { result } = runInScope(() => useTracks(CAMERA_WITH_PLACEHOLDER, { room }));

			expect(names(result.trackReferences.value)).toEqual([
				'ada camera',
				'ada screen_share',
				'bo screen_share',
				'me camera placeholder',
				'bo camera placeholder',
				'cy camera placeholder',
			]);
		});

		it('has the track in place of the placeholder while the camera is subscribed', () => {
			const room = createRoom();
			const ada = addRemote(room, 'ada');
			const { result } = runInScope(() => useTracks(CAMERA_WITH_PLACEHOLDER, { room }));
			expect(names(result.trackReferences.value)).toEqual([
				'me camera placeholder',
				'ada camera placeholder',
			]);

			const camera = publish(ada, Camera, true);
			update(room);
			expect(names(result.trackReferences.value)).toEqual(['ada camera', 'me camera placeholder']);

			ada.trackPublications.delete(camera.trackSid);
			update(room);
			expect(names(result.trackReferences.value)).toEqual([
				'me camera placeholder',
				'ada camera placeholder',
			]);
		});

		it('has a placeholder for a camera that is published and not subscribed', () => {
			const room = createRoom();
			publish(addRemote(room, 'ada'), Camera, false);

			const { result } = runInScope(() => useTracks(CAMERA_WITH_PLACEHOLDER, { room }));

			expect(names(result.trackReferences.value)).toEqual([
				'me camera placeholder',
				'ada camera placeholder',
			]);
		});

		it('has the published camera once, and no placeholder beside it, with the tracks that are not subscribed', () => {
			const room = createRoom();
			publish(addRemote(room, 'ada'), Camera, false);

			const { result } = runInScope(() => {
				return useTracks(CAMERA_WITH_PLACEHOLDER, { room, onlySubscribed: false });
			});

			expect(names(result.trackReferences.value)).toEqual(['ada camera', 'me camera placeholder']);
		});

		it('has no placeholder for a participant that left', () => {
			const room = createRoom();
			const ada = addRemote(room, 'ada');
			const { result } = runInScope(() => useTracks(CAMERA_WITH_PLACEHOLDER, { room }));

			room.remoteParticipants.delete('ada');
			room.emit(RoomEvent.ParticipantDisconnected, ada);

			expect(names(result.trackReferences.value)).toEqual(['me camera placeholder']);
		});

		it('has no placeholder for a source that does not ask for one', () => {
			const room = createRoom();
			addRemote(room, 'ada');

			const { result } = runInScope(() => {
				return useTracks([{ source: ScreenShare, withPlaceholder: false }], { room });
			});

			expect(result.trackReferences.value).toEqual([]);
		});
	});
});
