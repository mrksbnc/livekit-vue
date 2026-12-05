import * as componentsCore from '@livekit/components-core';
import type { RemoteParticipant, Room } from 'livekit-client';
import { ParticipantEvent } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useRemoteParticipant } from '#/composables/useRemoteParticipant.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return {
		...actual,
		connectedParticipantObserver: vi.fn(),
		participantByIdentifierObserver: vi.fn(),
	};
});

vi.mock('#/context/room.context.ts', () => ({ useEnsureRoomContext: vi.fn() }));

describe('useRemoteParticipant', () => {
	const room = { name: 'room' } as unknown as Room;
	const participant = { identity: 'alice' } as unknown as RemoteParticipant;
	let subject: Subject<RemoteParticipant | undefined>;

	beforeEach(() => {
		subject = new Subject();
		vi.mocked(useEnsureRoomContext).mockReturnValue(shallowRef(room));
		vi.mocked(componentsCore.connectedParticipantObserver).mockReturnValue(subject);
		vi.mocked(componentsCore.participantByIdentifierObserver).mockReturnValue(subject);
	});

	it('observes a participant by identity', () => {
		const { result } = runInScope(() =>
			useRemoteParticipant({
				identityOrIdentifier: 'alice',
				options: { updateOnlyOn: [ParticipantEvent.Active] },
			}),
		);

		expect(componentsCore.connectedParticipantObserver).toHaveBeenCalledWith(room, 'alice', {
			additionalEvents: [ParticipantEvent.Active],
		});
		expect(result.participant.value).toBeUndefined();

		subject.next(participant);

		expect(result.participant.value).toBe(participant);
	});

	it('observes a participant by identifier', () => {
		const identifier = { identity: 'alice' };

		runInScope(() => useRemoteParticipant({ identityOrIdentifier: identifier, options: {} }));

		expect(componentsCore.participantByIdentifierObserver).toHaveBeenCalledWith(room, identifier, {
			additionalEvents: [],
		});
	});

	it('clears the participant and logs when the observer fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		const { result } = runInScope(() =>
			useRemoteParticipant({ identityOrIdentifier: 'alice', options: {} }),
		);

		subject.next(participant);
		subject.error(new Error('failed'));

		expect(result.participant.value).toBeUndefined();
		expect(logSpy).toHaveBeenCalledWith('Error in remote participant observer:', expect.any(Error));
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() =>
			useRemoteParticipant({ identityOrIdentifier: 'alice', options: {} }),
		);

		expect(subject.observed).toBe(true);

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
