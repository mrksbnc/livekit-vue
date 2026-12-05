import type { LocalParticipant, RemoteParticipant } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useLocalParticipant } from '#/composables/useLocalParticipant.ts';
import { useParticipants } from '#/composables/useParticipants.ts';
import { useRemoteParticipants } from '#/composables/useRemoteParticipants.ts';

vi.mock('#/composables/useLocalParticipant.ts', () => ({ useLocalParticipant: vi.fn() }));
vi.mock('#/composables/useRemoteParticipants.ts', () => ({ useRemoteParticipants: vi.fn() }));

describe('useParticipants', () => {
	const local = { identity: 'local' } as unknown as LocalParticipant;
	const remoteA = { identity: 'a' } as unknown as RemoteParticipant;
	const remoteB = { identity: 'b' } as unknown as RemoteParticipant;
	const localParticipant = shallowRef<LocalParticipant | undefined>(undefined);
	const remoteParticipants = shallowRef<RemoteParticipant[]>([]);

	beforeEach(() => {
		localParticipant.value = undefined;
		remoteParticipants.value = [];
		vi.mocked(useLocalParticipant).mockReturnValue({ localParticipant } as never);
		vi.mocked(useRemoteParticipants).mockReturnValue({ participants: remoteParticipants });
	});

	it('lists the local participant first, then the remote participants', () => {
		localParticipant.value = local;
		remoteParticipants.value = [remoteA, remoteB];

		const { participants } = useParticipants();

		expect(participants.value).toEqual([local, remoteA, remoteB]);
	});

	it('lists only the remote participants while there is no local participant', () => {
		remoteParticipants.value = [remoteA];

		const { participants } = useParticipants();

		expect(participants.value).toEqual([remoteA]);
	});

	it('follows changes of the remote participants', () => {
		localParticipant.value = local;

		const { participants } = useParticipants();

		remoteParticipants.value = [remoteB];

		expect(participants.value).toEqual([local, remoteB]);
	});

	it('passes the room and the events to the composables it uses', () => {
		const room = { name: 'room' } as never;

		useParticipants({ room, updateOnlyOn: [] });

		expect(useRemoteParticipants).toHaveBeenCalledWith({ room, updateOnlyOn: [] });
		expect(useLocalParticipant).toHaveBeenCalledWith({ room });
	});
});
