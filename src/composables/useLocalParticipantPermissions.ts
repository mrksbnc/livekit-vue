import { log, participantPermissionObserver } from '@livekit/components-core';
import type { ParticipantPermission } from '@livekit/protocol';
import type { Room } from 'livekit-client';
import { shallowRef, watchEffect, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '@/context/room.context';

export interface UseLocalParticipantPermissionsOptions {
	readonly room?: Room;
}

export interface UseLocalParticipantPermissions {
	readonly permissions: ShallowRef<ParticipantPermission | undefined>;
}

export interface UseLocalParticipantPermissionsProps {
	readonly options: UseLocalParticipantPermissionsOptions;
}

export function useLocalParticipantPermissions(
	props: UseLocalParticipantPermissionsProps,
): UseLocalParticipantPermissions {
	const room = useEnsureRoomContext(props.options.room);

	const permissions = shallowRef<ParticipantPermission | undefined>(undefined);

	watchEffect((onCleanup) => {
		const observer = participantPermissionObserver(room.value.localParticipant);

		const subscription = observer.subscribe({
			next: (newPermissions) => {
				permissions.value = newPermissions;
			},
			error: (err: unknown) => {
				log.error('Error in participant permission observer:', err);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseLocalParticipantPermissions = {
		permissions,
	};

	return result;
}
