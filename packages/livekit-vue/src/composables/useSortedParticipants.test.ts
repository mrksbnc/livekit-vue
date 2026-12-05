import * as componentsCore from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useSortedParticipants } from '#/composables/useSortedParticipants.ts';
import { useSpeakingParticipants } from '#/composables/useSpeakingParticipants.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, sortParticipants: vi.fn((list: Participant[]) => list.toReversed()) };
});

vi.mock('#/composables/useSpeakingParticipants.ts', () => ({ useSpeakingParticipants: vi.fn() }));

describe('useSortedParticipants', () => {
	const alice = { identity: 'alice' } as unknown as Participant;
	const bob = { identity: 'bob' } as unknown as Participant;
	const activeSpeakers = shallowRef<Participant[]>([]);

	beforeEach(() => {
		activeSpeakers.value = [];
		vi.mocked(useSpeakingParticipants).mockReturnValue({ activeSpeakers });
	});

	it('sorts the participants it receives', () => {
		const { result } = runInScope(() => useSortedParticipants({ participants: [alice, bob] }));

		expect(result.sortedParticipants.value).toEqual([bob, alice]);
	});

	it('sorts again when the participants change', () => {
		const participants = shallowRef<Participant[]>([alice]);
		const { result } = runInScope(() => useSortedParticipants({ participants }));

		participants.value = [alice, bob];

		expect(result.sortedParticipants.value).toEqual([bob, alice]);
	});

	it('sorts again when the active speakers change', () => {
		runInScope(() => useSortedParticipants({ participants: [alice, bob] }));
		vi.mocked(componentsCore.sortParticipants).mockClear();

		activeSpeakers.value = [bob];

		expect(componentsCore.sortParticipants).toHaveBeenCalledWith([alice, bob]);
	});
});
