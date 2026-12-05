import { Participant, ParticipantEvent } from 'livekit-client';
import { describe, expect, it } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

import { usePermissionsOf } from '#/internal/permissions.ts';
import type { ParticipantPermission } from '#/types/participant.types.ts';

function grant(participant: Participant, permissions: Partial<ParticipantPermission>): void {
	Object.assign(participant, { permissions });
	participant.emit(ParticipantEvent.ParticipantPermissionsChanged, undefined);
}

describe('usePermissionsOf', () => {
	it('starts from the current permissions and follows changes', () => {
		const participant = new Participant('PA_ada', 'ada');
		Object.assign(participant, { permissions: { canPublish: false } });
		const scope = effectScope();
		const permissions = scope.run(() => usePermissionsOf(() => participant))!;
		expect(permissions.value?.canPublish).toBe(false);

		grant(participant, { canPublish: true });
		expect(permissions.value?.canPublish).toBe(true);

		scope.stop();
		grant(participant, { canPublish: false });
		expect(permissions.value?.canPublish).toBe(true);
	});

	it('moves to a new participant', async () => {
		const ada = new Participant('PA_ada', 'ada');
		const bob = new Participant('PA_bob', 'bob');
		Object.assign(bob, { permissions: { canPublishData: true } });
		const current = shallowRef<Participant>(ada);
		const scope = effectScope();
		const permissions = scope.run(() => usePermissionsOf(() => current.value))!;
		expect(permissions.value).toBeUndefined();

		current.value = bob;
		await nextTick();
		expect(permissions.value?.canPublishData).toBe(true);

		grant(ada, { canPublish: true });
		expect(permissions.value?.canPublish).toBeUndefined();
		scope.stop();
	});
});
