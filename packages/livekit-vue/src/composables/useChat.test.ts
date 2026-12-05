import { flushPromises } from '@vue/test-utils';
import { ConnectionState, Room, RoomEvent, type TextStreamInfo } from 'livekit-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { isExternalChatMessage, useChat, type ExternalChatMessage } from '#/composables/useChat.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

function external(id: string, timestamp: number, name: string): ExternalChatMessage {
	return { id, timestamp, message: `message ${id}`, author: { name }, source: 'Slack' };
}

describe('useChat', () => {
	afterEach(() => {
		stopScopes();
	});

	it('merges the external messages by time, and follows them', () => {
		const externalMessages = shallowRef<ExternalChatMessage[]>([external('b', 2000, 'Bo')]);
		const { result } = runInScope(() => useChat({ room: new Room(), externalMessages }));

		externalMessages.value = [external('c', 3000, 'Cy'), external('a', 1000, 'Al')];

		expect(result.chatMessages.value.map((message) => message.id)).toEqual(['a', 'c']);
	});

	it('adds a message with addMessage, with an id and the current time', () => {
		const { result } = runInScope(() =>
			useChat({ room: new Room(), externalMessages: [external('old', 1, 'Al')] }),
		);

		const added = result.addMessage({ message: 'hello', author: { name: 'Bot' }, source: 'Slack' });

		expect(added.id).toMatch(/^external-\d+$/u);
		expect(added.timestamp).toBeGreaterThan(1);
		expect(result.chatMessages.value.map((message) => message.message)).toEqual([
			'message old',
			'hello',
		]);
		expect(result.chatMessages.value.every(isExternalChatMessage)).toBe(true);
	});

	it('keeps working when the same room connects again', async () => {
		const room = new Room();
		let id = 0;
		vi.spyOn(room.localParticipant, 'sendText').mockImplementation(() => {
			id += 1;

			return Promise.resolve({ id: `m${id}`, timestamp: id } as unknown as TextStreamInfo);
		});
		vi.spyOn(room.localParticipant, 'publishData').mockResolvedValue(undefined);
		const { result } = runInScope(() => useChat({ room }));

		function connect(): void {
			room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Connecting);
			room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Connected);
		}

		connect();
		await result.send('first');
		await flushPromises();
		expect(result.chatMessages.value.map((message) => message.message)).toEqual(['first']);

		room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Disconnected);
		room.emit(RoomEvent.Disconnected);
		await flushPromises();
		expect(result.chatMessages.value).toEqual([]);

		connect();
		await result.send('second');
		await flushPromises();

		expect(result.chatMessages.value.map((message) => message.message)).toEqual(['second']);
		// The chat listens again for what the others send.
		expect(() => {
			room.registerTextStreamHandler('lk.chat', vi.fn());
		}).toThrow();
	});

	it('tells a room message from an external one', () => {
		expect(isExternalChatMessage({ id: '1', timestamp: 1, message: 'hi' })).toBe(false);
		expect(isExternalChatMessage(external('1', 1, 'Al'))).toBe(true);
	});
});
