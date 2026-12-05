import type { Room } from 'livekit-client';
import type { ShallowRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';
import { usePermissionsOf } from '#/internal/permissions.ts';
import type { ParticipantPermission } from '#/types/participant.types.ts';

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

	const permissions = usePermissionsOf(() => room.value.localParticipant);

	const result: UseLocalParticipantPermissions = {
		permissions,
	};

	return result;
}
