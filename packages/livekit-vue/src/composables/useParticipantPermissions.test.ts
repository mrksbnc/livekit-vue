import type { Participant } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef, toValue } from 'vue';

import { useParticipantPermissions } from '@/composables/useParticipantPermissions';
import { useEnsureParticipant } from '@/context/participant.context';
import { usePermissionsOf } from '@/internal/permissions';
import type { ParticipantPermission } from '@/types/participant.types';

vi.mock('@/context/participant.context', () => ({ useEnsureParticipant: vi.fn() }));
vi.mock('@/internal/permissions', () => ({ usePermissionsOf: vi.fn() }));

describe('useParticipantPermissions', () => {
	const participant = { identity: 'alice' } as unknown as Participant;
	const permissions = shallowRef<ParticipantPermission | undefined>({
		canPublish: true,
	} as unknown as ParticipantPermission);

	beforeEach(() => {
		vi.mocked(useEnsureParticipant).mockReturnValue(shallowRef(participant));
		vi.mocked(usePermissionsOf).mockReturnValue(permissions);
	});

	it('returns the permissions of the participant', () => {
		const result = useParticipantPermissions({ participant });

		expect(toValue(vi.mocked(useEnsureParticipant).mock.lastCall?.[0])).toBe(participant);
		expect(result.permissions).toBe(permissions);

		const getParticipant = vi.mocked(usePermissionsOf).mock.calls[0]?.[0];

		expect(typeof getParticipant === 'function' ? getParticipant() : undefined).toBe(participant);
	});

	it('uses the participant of the context by default', () => {
		useParticipantPermissions();

		expect(toValue(vi.mocked(useEnsureParticipant).mock.lastCall?.[0])).toBeUndefined();
	});
});
