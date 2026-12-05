import * as componentsCore from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef, toValue } from 'vue';

import { useIsSpeaking } from '#/composables/useIsSpeaking.ts';
import * as participantContext from '#/context/participant.context.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, createIsSpeakingObserver: vi.fn() };
});

vi.mock('#/context/participant.context.ts', () => ({
	useEnsureParticipant: vi.fn(),
}));

type ObserverNext = (value: boolean) => void;
type ObserverError = (error: Error) => void;

interface ObserverCallbacks {
	next: ObserverNext | null;
	error: ObserverError | null;
}

describe('useIsSpeaking', () => {
	const mockParticipant = {} as unknown as Participant;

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

		Object.defineProperty(mockParticipant, 'isSpeaking', {
			value: false,
			writable: true,
			configurable: true,
		});

		vi.spyOn(participantContext, 'useEnsureParticipant').mockReturnValue(
			shallowRef(mockParticipant),
		);

		vi.mocked(componentsCore.createIsSpeakingObserver).mockReturnValue(mockObservable as never);
	});

	it('should initialize with participant.isSpeaking value', () => {
		Object.defineProperty(mockParticipant, 'isSpeaking', { value: true });
		const { isSpeaking } = useIsSpeaking({ participant: mockParticipant });
		expect(isSpeaking.value).toBe(true);
	});

	it('should initialize as false if participant.isSpeaking is initially false', () => {
		Object.defineProperty(mockParticipant, 'isSpeaking', { value: false });
		const { isSpeaking } = useIsSpeaking({ participant: mockParticipant });
		expect(isSpeaking.value).toBe(false);
	});

	it('should create speaking observer with the ensured participant', () => {
		const ensuredParticipant = {
			...(mockParticipant as object),
			sid: 'ensured-p',
		} as unknown as Participant;
		vi.spyOn(participantContext, 'useEnsureParticipant').mockReturnValue(
			shallowRef(ensuredParticipant),
		);

		useIsSpeaking({ participant: mockParticipant });

		expect(toValue(vi.mocked(participantContext.useEnsureParticipant).mock.lastCall?.[0])).toBe(
			mockParticipant,
		);
		expect(componentsCore.createIsSpeakingObserver).toHaveBeenCalledWith(ensuredParticipant);
	});

	it('should update isSpeaking when observable emits', async () => {
		const { isSpeaking } = useIsSpeaking({ participant: mockParticipant });

		expect(isSpeaking.value).toBe(false);

		if (mockObserverCallbacks.next) {
			mockObserverCallbacks.next(true);
		}
		await nextTick();
		expect(isSpeaking.value).toBe(true);

		if (mockObserverCallbacks.next) {
			mockObserverCallbacks.next(false);
		}
		await nextTick();
		expect(isSpeaking.value).toBe(false);
	});

	it('should handle errors from the observable', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		useIsSpeaking({ participant: mockParticipant });

		if (mockObserverCallbacks.error) {
			mockObserverCallbacks.error(new Error('Speaking observer test error'));
		}
		await nextTick();

		expect(logSpy).toHaveBeenCalledWith('Speaking state observer error:', expect.any(Error));

		logSpy.mockRestore();
	});

	it('should unsubscribe from the observable on cleanup', () => {
		const scope = effectScope();

		scope.run(() => useIsSpeaking({ participant: mockParticipant }));
		scope.stop();

		expect(mockSubscribe.unsubscribe).toHaveBeenCalled();
	});
});
