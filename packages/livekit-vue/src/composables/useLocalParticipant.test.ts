import type { ParticipantMedia } from '@livekit/components-core';
import * as componentsCore from '@livekit/components-core';
import type { Room, LocalParticipant, TrackPublication } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

import { useLocalParticipant } from '#/composables/useLocalParticipant.ts';
import * as roomContext from '#/context/room.context.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, observeParticipantMedia: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({
	useEnsureRoomContext: vi.fn(),
}));

type ObserverNext = (value: ParticipantMedia<LocalParticipant>) => void;
type ObserverError = (error: Error) => void;

interface ObserverCallbacks {
	next: ObserverNext | null;
	error: ObserverError | null;
}

describe('useLocalParticipant', () => {
	const mockLocalParticipant = {
		isMicrophoneEnabled: false,
		isCameraEnabled: false,
		isScreenShareEnabled: false,
		lastMicrophoneError: undefined as Error | undefined,
		lastCameraError: undefined as Error | undefined,
	} as unknown as LocalParticipant;

	const mockRoom = {
		localParticipant: mockLocalParticipant,
	} as unknown as Room;

	const mockMicPub = { trackSid: 'mic-sid' } as unknown as TrackPublication;
	const mockCamPub = { trackSid: 'cam-sid' } as unknown as TrackPublication;

	const mockSubscribe = {
		unsubscribe: vi.fn(),
	};

	const mockObserverCallbacks: ObserverCallbacks = {
		next: null,
		error: null,
	};

	const mockObservable = {
		subscribe: vi.fn((observer: { next: ObserverNext; error: ObserverError }) => {
			mockObserverCallbacks.next = observer.next;
			mockObserverCallbacks.error = observer.error;
			return mockSubscribe;
		}),
	};

	beforeEach(() => {
		vi.clearAllMocks();

		Object.defineProperty(mockLocalParticipant, 'isMicrophoneEnabled', {
			value: false,
			writable: true,
			configurable: true,
		});
		Object.defineProperty(mockLocalParticipant, 'isCameraEnabled', {
			value: false,
			writable: true,
			configurable: true,
		});
		Object.defineProperty(mockLocalParticipant, 'isScreenShareEnabled', {
			value: false,
			writable: true,
			configurable: true,
		});
		Object.defineProperty(mockLocalParticipant, 'lastMicrophoneError', {
			value: undefined,
			writable: true,
			configurable: true,
		});
		Object.defineProperty(mockLocalParticipant, 'lastCameraError', {
			value: undefined,
			writable: true,
			configurable: true,
		});

		mockRoom.localParticipant = mockLocalParticipant;

		vi.spyOn(roomContext, 'useEnsureRoomContext').mockReturnValue(shallowRef(mockRoom) as never);
		vi.mocked(componentsCore.observeParticipantMedia).mockReturnValue(mockObservable as never);
	});

	it('should initialize with local participant state from room context', () => {
		Object.defineProperty(mockLocalParticipant, 'isMicrophoneEnabled', { value: true });
		Object.defineProperty(mockLocalParticipant, 'isCameraEnabled', { value: true });
		const testError = new Error('TestCamError');
		Object.defineProperty(mockLocalParticipant, 'lastCameraError', { value: testError });

		const result = useLocalParticipant();

		expect(result.localParticipant.value).toBe(mockLocalParticipant);
		expect(result.isMicrophoneEnabled.value).toBe(true);
		expect(result.isCameraEnabled.value).toBe(true);
		expect(result.isScreenShareEnabled.value).toBe(false);
		expect(result.lastMicrophoneError.value).toBeUndefined();
		expect(result.lastCameraError.value).toBe(testError);
		expect(result.microphoneTrack.value).toBeUndefined();
		expect(result.cameraTrack.value).toBeUndefined();
	});

	it('should create observer with the local participant', () => {
		useLocalParticipant();
		expect(componentsCore.observeParticipantMedia).toHaveBeenCalledWith(mockLocalParticipant);
	});

	it('should update state when observer emits', async () => {
		const result = useLocalParticipant();

		const updatedState: ParticipantMedia<LocalParticipant> = {
			isCameraEnabled: true,
			isMicrophoneEnabled: true,
			isScreenShareEnabled: true,
			cameraTrack: mockCamPub,
			microphoneTrack: mockMicPub,
			participant: {
				...(mockLocalParticipant as object),
				lastCameraError: new Error('UpdatedError'),
			} as unknown as LocalParticipant,
		};

		if (mockObserverCallbacks.next) {
			mockObserverCallbacks.next(updatedState);
		}
		await nextTick();

		expect(result.isMicrophoneEnabled.value).toBe(true);
		expect(result.isCameraEnabled.value).toBe(true);
		expect(result.isScreenShareEnabled.value).toBe(true);
		expect(result.microphoneTrack.value).toBe(mockMicPub);
		expect(result.cameraTrack.value).toBe(mockCamPub);
		expect(result.lastCameraError.value).toEqual(new Error('UpdatedError'));
		expect(result.localParticipant.value).toEqual(updatedState.participant);
	});

	it('should handle errors from the observable', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		useLocalParticipant();

		if (mockObserverCallbacks.error) {
			mockObserverCallbacks.error(new Error('Observer test error'));
		}
		await nextTick();

		expect(logSpy).toHaveBeenCalledWith(
			'Error in participant media observable:',
			expect.any(Error),
		);

		logSpy.mockRestore();
	});

	it('should accept a custom room in props', () => {
		const customParticipant = {
			...(mockLocalParticipant as object),
			sid: 'custom-p',
		} as unknown as LocalParticipant;
		const customRoom = { localParticipant: customParticipant } as unknown as Room;

		vi.spyOn(roomContext, 'useEnsureRoomContext').mockReturnValue(shallowRef(customRoom) as never);

		useLocalParticipant({ room: customRoom });

		expect(roomContext.useEnsureRoomContext).toHaveBeenCalledWith(customRoom);
		expect(componentsCore.observeParticipantMedia).toHaveBeenCalledWith(customParticipant);
	});

	it('should unsubscribe from the observable on cleanup', () => {
		const scope = effectScope();

		scope.run(() => useLocalParticipant());
		scope.stop();

		expect(mockObservable.subscribe).toHaveBeenCalled();
		expect(mockSubscribe.unsubscribe).toHaveBeenCalled();
	});
});
