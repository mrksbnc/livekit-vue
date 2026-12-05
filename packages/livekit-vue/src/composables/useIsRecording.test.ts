import * as componentsCore from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { ConnectionState } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref, shallowRef } from 'vue';

import { useConnectionState } from '#/composables/useConnectionState.ts';
import { useIsRecording } from '#/composables/useIsRecording.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, recordingStatusObservable: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({ useEnsureRoomContext: vi.fn() }));
vi.mock('#/composables/useConnectionState.ts', () => ({ useConnectionState: vi.fn() }));

describe('useIsRecording', () => {
	const room = { isRecording: true } as unknown as Room;
	let subject: Subject<boolean>;

	beforeEach(() => {
		subject = new Subject();
		vi.mocked(useEnsureRoomContext).mockReturnValue(shallowRef(room));
		vi.mocked(useConnectionState).mockReturnValue({
			connectionState: ref(ConnectionState.Connected),
		} as never);
		vi.mocked(componentsCore.recordingStatusObservable).mockReturnValue(subject);
	});

	it('starts with the recording state of the room', () => {
		const { result } = runInScope(() => useIsRecording({ room }));

		expect(useEnsureRoomContext).toHaveBeenCalledWith(room);
		expect(result.isRecording.value).toBe(true);
	});

	it('follows the recording status', () => {
		const { result } = runInScope(() => useIsRecording({}));

		subject.next(false);

		expect(result.isRecording.value).toBe(false);
	});

	it('logs when the observer fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		runInScope(() => useIsRecording({}));
		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith('Recording status observer error:', expect.any(Error));
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() => useIsRecording({}));

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
