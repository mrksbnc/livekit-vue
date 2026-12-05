import * as componentsCore from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useRoomInfo, type RoomInfo } from '#/composables/useRoomInfo.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, roomInfoObserver: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({ useEnsureRoomContext: vi.fn() }));

describe('useRoomInfo', () => {
	const room = { name: 'standup', metadata: 'daily' } as unknown as Room;
	let subject: Subject<RoomInfo>;

	beforeEach(() => {
		subject = new Subject();
		vi.mocked(useEnsureRoomContext).mockReturnValue(shallowRef(room));
		vi.mocked(componentsCore.roomInfoObserver).mockReturnValue(subject);
	});

	it('starts with the name and metadata of the room', () => {
		const { result } = runInScope(() => useRoomInfo());

		expect(result.info.value).toEqual({ name: 'standup', metadata: 'daily' });
	});

	it('follows the room info observer', () => {
		const { result } = runInScope(() => useRoomInfo({ room }));

		subject.next({ name: 'retro', metadata: undefined });

		expect(useEnsureRoomContext).toHaveBeenCalledWith(room);
		expect(result.info.value).toEqual({ name: 'retro', metadata: undefined });
	});

	it('logs when the observer fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		runInScope(() => useRoomInfo());
		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith('Error in room info observer:', expect.any(Error));
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() => useRoomInfo());

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
