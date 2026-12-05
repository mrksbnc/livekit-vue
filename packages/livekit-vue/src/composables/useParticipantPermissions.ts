import type { Participant } from 'livekit-client';
import type { ShallowRef } from 'vue';

import { useEnsureParticipant } from '@/context';
import { usePermissionsOf } from '@/internal/permissions';
import type { ParticipantPermission } from '@/types/participant.types';

export interface UseParticipantPermissionsProps {
	readonly participant?: Participant;
}

export interface UseParticipantPermissions {
	readonly permissions: ShallowRef<ParticipantPermission | undefined>;
}

export function useParticipantPermissions(
	props: UseParticipantPermissionsProps = {},
): UseParticipantPermissions {
	const participant = useEnsureParticipant(() => props.participant);

	const permissions = usePermissionsOf(() => participant.value);

	const result: UseParticipantPermissions = {
		permissions,
	};

	return result;
}
