import * as componentsCore from '@livekit/components-core';
import type { Participant, Room } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useSpeakingParticipants } from '#/composables/useSpeakingParticipants.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, activeSpeakerObserver: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({ useEnsureRoomContext: vi.fn() }));

describe('useSpeakingParticipants', () => {
	const alice = { identity: 'alice' } as unknown as Participant;
	const bob = { identity: 'bob' } as unknown as Participant;
	let subject: Subject<Participant[]>;

	beforeEach(() => {
		subject = new Subject();
		const room = { activeSpeakers: [alice] } as unknown as Room;

		vi.mocked(useEnsureRoomContext).mockReturnValue(shallowRef(room));
		vi.mocked(componentsCore.activeSpeakerObserver).mockReturnValue(subject);
	});

	it('starts with the active speakers of the room', () => {
		const { result } = runInScope(() => useSpeakingParticipants());

		expect(result.activeSpeakers.value).toEqual([alice]);
	});

	it('follows the active speaker observer', () => {
		const { result } = runInScope(() => useSpeakingParticipants());

		subject.next([bob, alice]);

		expect(result.activeSpeakers.value).toEqual([bob, alice]);
	});

	it('logs when the observer fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		runInScope(() => useSpeakingParticipants());
		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith('Error in active speaker observer:', expect.any(Error));
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() => useSpeakingParticipants());

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
