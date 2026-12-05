import * as componentsCore from '@livekit/components-core';
import type { TrackReference } from '@livekit/components-core';
import type { Participant, Room } from 'livekit-client';
import { Track } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, shallowRef } from 'vue';

import { useParticipantTracks } from '#/composables/useParticipantTracks.ts';
import { useMaybeParticipantContext } from '#/context/participant.context.ts';
import { useMaybeRoomContext } from '#/context/room.context.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, participantTracksObservable: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({ useMaybeRoomContext: vi.fn() }));
vi.mock('#/context/participant.context.ts', () => ({ useMaybeParticipantContext: vi.fn() }));

describe('useParticipantTracks', () => {
	const contextParticipant = { identity: 'context' } as unknown as Participant;
	const propParticipant = { identity: 'prop' } as unknown as Participant;
	const roomParticipant = { identity: 'alice' } as unknown as Participant;
	const room = {
		getParticipantByIdentity: vi.fn((identity: string) =>
			identity === 'alice' ? roomParticipant : undefined,
		),
	} as unknown as Room;
	const sources = [Track.Source.Camera];
	let subject: Subject<TrackReference[]>;

	beforeEach(() => {
		subject = new Subject();
		vi.mocked(useMaybeRoomContext).mockReturnValue(shallowRef(room));
		vi.mocked(useMaybeParticipantContext).mockReturnValue(shallowRef(contextParticipant));
		vi.mocked(componentsCore.participantTracksObservable).mockReturnValue(subject);
	});

	it('observes the participant it receives', () => {
		const trackRef = { participant: propParticipant } as unknown as TrackReference;
		const { result } = runInScope(() =>
			useParticipantTracks({ sources, participant: propParticipant }),
		);

		subject.next([trackRef]);

		expect(componentsCore.participantTracksObservable).toHaveBeenCalledWith(propParticipant, {
			sources,
		});
		expect(result.trackReferences.value).toEqual([trackRef]);
	});

	it('finds the participant by identity in the room', () => {
		runInScope(() => useParticipantTracks({ sources, participantIdentity: 'alice' }));

		expect(componentsCore.participantTracksObservable).toHaveBeenCalledWith(roomParticipant, {
			sources,
		});
	});

	it('falls back to the participant of the context', () => {
		runInScope(() => useParticipantTracks({ sources }));

		expect(componentsCore.participantTracksObservable).toHaveBeenCalledWith(contextParticipant, {
			sources,
		});
	});

	it('returns no tracks without a participant', async () => {
		vi.mocked(useMaybeParticipantContext).mockReturnValue(undefined);

		const { result } = runInScope(() =>
			useParticipantTracks({ sources, participantIdentity: 'nobody' }),
		);

		await nextTick();

		expect(result.trackReferences.value).toEqual([]);
		expect(componentsCore.participantTracksObservable).not.toHaveBeenCalled();
	});

	it('clears the tracks and logs when the observable fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		const { result } = runInScope(() =>
			useParticipantTracks({ sources, participant: propParticipant }),
		);

		subject.next([{ participant: propParticipant } as unknown as TrackReference]);
		subject.error(new Error('failed'));

		expect(result.trackReferences.value).toEqual([]);
		expect(logSpy).toHaveBeenCalledWith(
			'Error in participant tracks observable:',
			expect.any(Error),
		);
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() =>
			useParticipantTracks({ sources, participant: propParticipant }),
		);

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
