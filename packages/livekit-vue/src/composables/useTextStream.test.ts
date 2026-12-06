import * as componentsCore from '@livekit/components-core';
import type { TextStreamData } from '@livekit/components-core';
import { ConnectionState, Room, type TextStreamWriter } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref, shallowRef } from 'vue';

import { useConnectionState } from '#/composables/useConnectionState.ts';
import { useTextStream } from '#/composables/useTextStream.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, setupTextStream: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({ useEnsureRoomContext: vi.fn() }));
vi.mock('#/composables/useConnectionState.ts', () => ({ useConnectionState: vi.fn() }));

function createWriter(): TextStreamWriter {
	return {
		close: vi.fn(async () => {}),
		write: vi.fn(async () => {}),
	} as unknown as TextStreamWriter;
}

describe('useTextStream', () => {
	const connectionState = ref(ConnectionState.Connected);
	const sendText = vi.fn(() => Promise.resolve({ id: 'S1', topic: 'chat', timestamp: 1 }));
	const streamText = vi.fn(() => Promise.resolve(createWriter()));
	const room = {
		localParticipant: { sendText, streamText },
		registerTextStreamHandler: vi.fn(),
		unregisterTextStreamHandler: vi.fn(),
	} as unknown as Room;
	let streams: Subject<TextStreamData[]>;

	beforeEach(() => {
		streams = new Subject();
		connectionState.value = ConnectionState.Connected;
		vi.mocked(useEnsureRoomContext).mockReturnValue(shallowRef(room));
		vi.mocked(useConnectionState).mockReturnValue({ connectionState } as never);
		vi.mocked(componentsCore.setupTextStream).mockReturnValue(streams);
	});

	it('collects the text streams of the topic', () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));
		const data = [{ text: 'Hi' }] as unknown as TextStreamData[];

		streams.next(data);

		expect(componentsCore.setupTextStream).toHaveBeenCalledWith(room, 'chat');
		expect(result.topic.value).toBe('chat');
		expect(result.textStreams.value).toEqual(data);
	});

	it('does not collect streams while disconnected', () => {
		connectionState.value = ConnectionState.Disconnected;

		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));

		expect(componentsCore.setupTextStream).not.toHaveBeenCalled();
		expect(result.textStreams.value).toEqual([]);
	});

	it('registers the message handler instead of collecting', () => {
		const onMessage = vi.fn();
		const { scope } = runInScope(() => useTextStream({ topic: 'chat', onMessage }));

		expect(room.registerTextStreamHandler).toHaveBeenCalledWith('chat', onMessage);
		expect(componentsCore.setupTextStream).not.toHaveBeenCalled();

		scope.stop();

		expect(room.unregisterTextStreamHandler).toHaveBeenCalledWith('chat');
	});

	it('sends text on the topic, and reports it while sending', async () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));
		const pending = result.sendText('Hello');

		expect(result.isSending.value).toBe(true);
		await expect(pending).resolves.toEqual({ id: 'S1', topic: 'chat', timestamp: 1 });
		expect(sendText).toHaveBeenCalledWith('Hello', { topic: 'chat' });
		expect(result.isSending.value).toBe(false);
	});

	it('refuses to send empty text', async () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));

		await expect(result.sendText('  ')).rejects.toThrow('Cannot send empty text');
	});

	it('opens a stream, and closes the previous one first', async () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));
		const first = await result.streamText();
		const originalClose: unknown = vi.mocked(streamText).mock.results[0]?.value;

		expect(result.activeWriter.value).toBe(first);
		expect(result.isSending.value).toBe(true);
		expect(originalClose).toBeDefined();

		const second = await result.streamText();

		expect(result.activeWriter.value).toBe(second);

		await second.close();

		expect(result.activeWriter.value).toBeNull();
		expect(result.isSending.value).toBe(false);
	});

	it('keeps the previous stream open when auto close is off', async () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat', autoCloseStreams: false }));
		const first = await result.streamText();
		const firstClose = vi.spyOn(first, 'close');

		await result.streamText();

		expect(firstClose).not.toHaveBeenCalled();
	});

	it('is not sending any more after a stream failed to open', async () => {
		streamText.mockRejectedValueOnce(new Error('not connected'));

		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));
		const opening = result.streamText();

		expect(result.isSending.value).toBe(true);
		await expect(opening).rejects.toThrow('not connected');
		expect(result.isSending.value).toBe(false);
		expect(result.activeWriter.value).toBeNull();
	});

	it('keeps the newer stream when an older one closes', async () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat', autoCloseStreams: false }));
		const first = await result.streamText();
		const second = await result.streamText();

		await first.close();

		expect(result.activeWriter.value).toBe(second);
		expect(result.isSending.value).toBe(true);

		await result.closeActiveStream();

		expect(result.activeWriter.value).toBeNull();
		expect(result.isSending.value).toBe(false);
	});

	it('reports an open stream also after a text was sent beside it', async () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));

		await result.streamText();
		await result.sendText('Hello');

		expect(result.isSending.value).toBe(true);
	});

	it('logs when the stream cannot close', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		const writer = createWriter();

		vi.mocked(writer.close).mockRejectedValue(new Error('closed'));
		streamText.mockResolvedValueOnce(writer);

		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));

		await result.streamText();
		await result.closeActiveStream();

		expect(logSpy).toHaveBeenCalledWith('Error closing text stream writer', expect.any(Error));
		expect(result.activeWriter.value).not.toBeNull();
	});

	it('does nothing when it closes without a stream', async () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));

		await expect(result.closeActiveStream()).resolves.toBeUndefined();
	});

	it('registers and unregisters a handler on demand', () => {
		const handler = vi.fn();
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));

		result.registerHandler(handler);
		result.unregisterHandler();

		expect(room.registerTextStreamHandler).toHaveBeenCalledWith('chat', handler);
		expect(room.unregisterTextStreamHandler).toHaveBeenCalledWith('chat');
	});

	it('does not collect while a registered handler has the topic', () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));

		streams.next([{ text: 'Hi' }] as unknown as TextStreamData[]);
		result.registerHandler(vi.fn());

		expect(streams.observed).toBe(false);
		expect(result.textStreams.value).toEqual([]);

		result.unregisterHandler();

		expect(streams.observed).toBe(true);
	});

	it('keeps what it collected while the room reconnects', () => {
		const { result } = runInScope(() => useTextStream({ topic: 'chat' }));
		const data = [{ text: 'Hi' }] as unknown as TextStreamData[];

		streams.next(data);
		connectionState.value = ConnectionState.Reconnecting;
		connectionState.value = ConnectionState.Connected;

		expect(result.textStreams.value).toEqual(data);
		expect(componentsCore.setupTextStream).toHaveBeenCalledOnce();
	});

	describe('with a room of the client, which takes one handler for a topic', () => {
		let clientRoom: Room;

		beforeEach(async () => {
			const actual = await vi.importActual<typeof componentsCore>('@livekit/components-core');

			clientRoom = new Room();
			vi.spyOn(clientRoom, 'registerTextStreamHandler');
			vi.spyOn(clientRoom, 'unregisterTextStreamHandler');
			vi.mocked(componentsCore.setupTextStream).mockImplementation(actual.setupTextStream);
			vi.mocked(useEnsureRoomContext).mockReturnValue(shallowRef(clientRoom));
		});

		it('gives the topic that it collects to a registered handler, and collects again after it', () => {
			const handler = vi.fn();
			const { result } = runInScope(() => useTextStream({ topic: 'notes' }));

			expect(clientRoom.registerTextStreamHandler).toHaveBeenCalledOnce();

			result.registerHandler(handler);

			expect(clientRoom.unregisterTextStreamHandler).toHaveBeenCalledOnce();
			expect(clientRoom.registerTextStreamHandler).toHaveBeenLastCalledWith('notes', handler);

			result.unregisterHandler();

			expect(clientRoom.unregisterTextStreamHandler).toHaveBeenCalledTimes(2);
			expect(clientRoom.registerTextStreamHandler).toHaveBeenCalledTimes(3);
			expect(clientRoom.registerTextStreamHandler).not.toHaveBeenLastCalledWith('notes', handler);
		});

		it('gives the topic of onMessage to a registered handler, and back', () => {
			const onMessage = vi.fn();
			const handler = vi.fn();
			const { result } = runInScope(() => useTextStream({ topic: 'notes', onMessage }));

			result.registerHandler(handler);

			expect(clientRoom.registerTextStreamHandler).toHaveBeenLastCalledWith('notes', handler);

			result.unregisterHandler();

			expect(clientRoom.registerTextStreamHandler).toHaveBeenLastCalledWith('notes', onMessage);
			expect(clientRoom.registerTextStreamHandler).toHaveBeenCalledTimes(3);
		});

		it('leaves the topic free when its scope ends', () => {
			const { result, scope } = runInScope(() => useTextStream({ topic: 'notes' }));

			result.registerHandler(vi.fn());
			scope.stop();

			expect(() => {
				clientRoom.registerTextStreamHandler('notes', vi.fn());
			}).not.toThrow();
		});
	});
});
