import { ParticipantEvent, type Participant } from 'livekit-client';
import { shallowRef, watchEffect, type ShallowRef } from 'vue';

import type { ParticipantPermission } from '#/types/participant.types.ts';

export function usePermissionsOf(
	participant: () => Participant | undefined,
): ShallowRef<ParticipantPermission | undefined> {
	const permissions = shallowRef<ParticipantPermission | undefined>(undefined);

	watchEffect((onCleanup) => {
		const current = participant();

		function update(): void {
			permissions.value = current?.permissions;
		}

		update();

		if (current === undefined) {
			return;
		}

		current.on(ParticipantEvent.ParticipantPermissionsChanged, update);

		onCleanup(() => {
			current.off(ParticipantEvent.ParticipantPermissionsChanged, update);
		});
	});

	return permissions;
}
