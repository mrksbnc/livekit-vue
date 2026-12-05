import * as componentsCore from '@livekit/components-core';
import type { ReceivedDataMessage } from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useDataChannel } from '#/composables/useDataChannel.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, setupDataMessageHandler: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({ useEnsureRoomContext: vi.fn() }));

describe('useDataChannel', () => {
	const room = { name: 'room' } as unknown as Room;
	const send = vi.fn(async () => {});
	let messages: Subject<ReceivedDataMessage>;
	let sending: Subject<boolean>;

	beforeEach(() => {
		messages = new Subject();
		sending = new Subject();
		send.mockClear();
		vi.mocked(useEnsureRoomContext).mockReturnValue(shallowRef(room));
		vi.mocked(componentsCore.setupDataMessageHandler).mockReturnValue({
			messageObservable: messages,
			isSendingObservable: sending,
			send,
		} as never);
	});

	it('takes a callback alone', () => {
		const onMessage = vi.fn();

		runInScope(() => useDataChannel(onMessage));

		expect(componentsCore.setupDataMessageHandler).toHaveBeenCalledWith(room, undefined, onMessage);
	});

	it('takes a topic and a callback in an object', () => {
		const onMessage = vi.fn();

		runInScope(() => useDataChannel({ topic: 'chat', onMessage }));

		expect(componentsCore.setupDataMessageHandler).toHaveBeenCalledWith(room, 'chat', onMessage);
	});

	it('exposes the last message and the sending state', () => {
		const { result } = runInScope(() => useDataChannel({ topic: 'chat' }));
		const message = { topic: 'chat', payload: new Uint8Array([1]) } as never;

		messages.next(message);
		sending.next(true);

		expect(result.message.value).toBe(message);
		expect(result.isSending.value).toBe(true);
	});

	it('sends a payload through the handler', async () => {
		const { result } = runInScope(() => useDataChannel({ topic: 'chat' }));
		const payload = new Uint8Array([1, 2]);

		await result.send(payload, { reliable: true });

		expect(send).toHaveBeenCalledWith(payload, { reliable: true });
	});

	it('unsubscribes from both observables when its scope stops', () => {
		const { scope } = runInScope(() => useDataChannel({ topic: 'chat' }));

		scope.stop();

		expect(messages.observed).toBe(false);
		expect(sending.observed).toBe(false);
	});
});
