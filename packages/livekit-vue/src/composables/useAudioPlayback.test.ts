import * as componentsCore from '@livekit/components-core';
import { Room } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

import { useAudioPlayback } from '#/composables/useAudioPlayback.ts';
import * as roomContext from '#/context/room.context.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, roomAudioPlaybackAllowedObservable: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({
	useEnsureRoomContext: vi.fn(),
}));

describe('useAudioPlayback', () => {
	let room: Room;
	let playback: Subject<{ canPlayAudio: boolean }>;

	function setCanPlaybackAudio(value: boolean): void {
		Object.defineProperty(room, 'canPlaybackAudio', { configurable: true, value });
	}

	beforeEach(() => {
		vi.clearAllMocks();
		room = new Room();
		vi.spyOn(room, 'startAudio').mockResolvedValue(undefined);
		setCanPlaybackAudio(false);
		playback = new Subject<{ canPlayAudio: boolean }>();
		vi.spyOn(roomContext, 'useEnsureRoomContext').mockReturnValue(shallowRef<Room>(room));
		vi.mocked(componentsCore.roomAudioPlaybackAllowedObservable).mockReturnValue(playback);
	});

	it('should initialize with room.canPlaybackAudio value', () => {
		setCanPlaybackAudio(true);

		const { canPlayAudio } = useAudioPlayback({});

		expect(canPlayAudio.value).toBe(true);
	});

	it('should create audio playback observable from the room', () => {
		useAudioPlayback({});

		expect(componentsCore.roomAudioPlaybackAllowedObservable).toHaveBeenCalledWith(room);
	});

	it('should update canPlayAudio when observable emits', async () => {
		const { canPlayAudio } = useAudioPlayback({});

		expect(canPlayAudio.value).toBe(false);

		playback.next({ canPlayAudio: true });
		await nextTick();

		expect(canPlayAudio.value).toBe(true);
	});

	it('should handle errors from the observable', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		useAudioPlayback({});
		playback.error(new Error('Test error'));
		await nextTick();

		expect(logSpy).toHaveBeenCalledWith('Audio playback observable error:', expect.any(Error));
	});

	it('should call room.startAudio when startAudio is called', async () => {
		const { startAudio } = useAudioPlayback({});

		await startAudio();

		expect(room.startAudio).toHaveBeenCalled();
	});

	it('should handle errors when starting audio', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		vi.spyOn(room, 'startAudio').mockRejectedValueOnce(new Error('Start audio error'));

		const { startAudio } = useAudioPlayback({});

		await startAudio();

		expect(logSpy).toHaveBeenCalledWith('Failed to start audio playback:', expect.any(Error));
	});

	it('should accept a custom room in props', () => {
		const customRoom = new Room();

		useAudioPlayback({ room: customRoom });

		expect(roomContext.useEnsureRoomContext).toHaveBeenCalledWith(customRoom);
	});

	it('should unsubscribe from the observable when the scope ends', () => {
		const scope = effectScope();

		scope.run(() => useAudioPlayback({}));

		expect(playback.observed).toBe(true);

		scope.stop();

		expect(playback.observed).toBe(false);
	});
});
