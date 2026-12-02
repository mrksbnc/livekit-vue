import { log, participantPermissionObserver } from '@livekit/components-core';
import type { ParticipantPermission } from '@livekit/protocol';
import type { Participant } from 'livekit-client';
import { shallowRef, watchEffect, type ShallowRef } from 'vue';

import { useEnsureParticipant } from '@/context';

export interface UseParticipantPermissionsProps {
	readonly participant?: Participant;
}

export interface UseParticipantPermissions {
	readonly permissions: ShallowRef<ParticipantPermission | undefined>;
}

export function useParticipantPermissions(
	props: UseParticipantPermissionsProps = {},
): UseParticipantPermissions {
	const participant = useEnsureParticipant(props.participant);
	const permissions = shallowRef<ParticipantPermission | undefined>(undefined);

	watchEffect((onCleanup) => {
		const subscription = participantPermissionObserver(participant.value).subscribe({
			next: (newPermissions) => {
				permissions.value = newPermissions;
			},
			error: (error: unknown) => {
				log.error('Error in participant permission observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseParticipantPermissions = {
		permissions,
	};

	return result;
}
