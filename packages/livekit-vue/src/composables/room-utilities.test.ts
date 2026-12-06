import type { TextStreamData } from '@livekit/components-core';
import * as componentsCore from '@livekit/components-core';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { BehaviorSubject } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

import { useEvents } from '#/composables/useEvents.ts';
import { useSequentialRoomConnectDisconnect } from '#/composables/useSequentialRoomConnectDisconnect.ts';
import { useTranscriptions } from '#/composables/useTranscriptions.ts';
import { TypedEmitter } from '#/internal/index.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, setupTextStream: vi.fn() };
});

function connectedRoom(): Room {
	const room = new Room();
	Object.defineProperty(room, 'state', { value: ConnectionState.Connected, configurable: true });
	return room;
}

/** A room whose connect and disconnect do nothing, and succeed. */
function quietRoom(): Room {
	const room = new Room();

	vi.spyOn(room, 'connect').mockResolvedValue(undefined);
	vi.spyOn(room, 'disconnect').mockResolvedValue(undefined);

	return room;
}

/** Lets the queue take its next call. */
async function flushQueue(): Promise<void> {
	await new Promise<void>((resolve) => {
		setTimeout(resolve, 0);
	});
}

function stream(identity: string, trackSid: string, text: string): TextStreamData {
	return {
		text,
		participantInfo: { identity },
		streamInfo: {
			id: `${identity}-${text}`,
			topic: 'lk.transcription',
			timestamp: 0,
			attributes: { 'lk.transcribed_track_id': trackSid },
		},
	} as unknown as TextStreamData;
}

describe('TypedEmitter', () => {
	it('calls a once listener a single time', () => {
		const emitter = new TypedEmitter<{ ping: (n: number) => void }>();
		const listener = vi.fn();
		emitter.once('ping', listener);
		expect(emitter.emit('ping', 1)).toBe(true);
		expect(emitter.emit('ping', 2)).toBe(false);
		expect(listener).toHaveBeenCalledExactlyOnceWith(1);
	});
});

describe('useEvents', () => {
	it('listens on the emitter under internal and stops with the scope', () => {
		const emitter = new TypedEmitter<{ ping: (n: number) => void }>();
		const handler = vi.fn();
		const scope = effectScope();
		scope.run(() => useEvents({ internal: { emitter } }, 'ping', handler));

		emitter.emit('ping', 1);
		scope.stop();
		emitter.emit('ping', 2);
		expect(handler).toHaveBeenCalledExactlyOnceWith(1);
	});

	it('moves to a new emitter when the target changes', async () => {
		const first = new TypedEmitter<{ ping: () => void }>();
		const second = new TypedEmitter<{ ping: () => void }>();
		const target = shallowRef<TypedEmitter<{ ping: () => void }> | null>(first);
		const handler = vi.fn();
		effectScope().run(() => useEvents(target, 'ping', handler));

		target.value = second;
		await nextTick();
		first.emit('ping');
		second.emit('ping');
		expect(handler).toHaveBeenCalledOnce();
	});
});

describe('useTranscriptions', () => {
	it('filters the transcriptions by participant and track', async () => {
		const subject = new BehaviorSubject<TextStreamData[]>([
			stream('agent', 'TR_a', 'hello'),
			stream('user', 'TR_u', 'hi'),
			stream('agent', 'TR_b', 'again'),
		]);
		vi.mocked(componentsCore.setupTextStream).mockReturnValue(subject);
		const room = connectedRoom();

		const scope = effectScope();
		const result = scope.run(() => ({
			all: useTranscriptions({ room }).transcriptions,
			agent: useTranscriptions({ room, participantIdentities: ['agent'] }).transcriptions,
			track: useTranscriptions({ room, trackSids: () => ['TR_b'] }).transcriptions,
		}))!;
		await nextTick();

		expect(result.all.value.map((s) => s.text)).toEqual(['hello', 'hi', 'again']);
		expect(result.agent.value.map((s) => s.text)).toEqual(['hello', 'again']);
		expect(result.track.value.map((s) => s.text)).toEqual(['again']);
		scope.stop();
	});
});

describe('useSequentialRoomConnectDisconnect', () => {
	it('runs the calls in the order they were made', async () => {
		const room = new Room();
		const order: string[] = [];
		let finishConnect: (() => void) | undefined;
		vi.spyOn(room, 'connect').mockImplementation(
			() =>
				new Promise<void>((resolve) => {
					finishConnect = () => {
						order.push('connect');
						resolve();
					};
				}),
		);
		vi.spyOn(room, 'disconnect').mockImplementation(() => {
			order.push('disconnect');

			return Promise.resolve();
		});

		const { connect, disconnect } = effectScope().run(() =>
			useSequentialRoomConnectDisconnect(room),
		)!;
		const connected = connect('wss://example.test', 'token');
		const disconnected = disconnect();
		await vi.waitFor(() => {
			expect(finishConnect).toBeDefined();
		});
		expect(order).toEqual([]);

		finishConnect!();
		await Promise.all([connected, disconnected]);
		expect(order).toEqual(['connect', 'disconnect']);
	});

	it('rejects without a room', async () => {
		const { connect } = effectScope().run(() => useSequentialRoomConnectDisconnect(undefined))!;
		await expect(connect('wss://example.test', 'token')).rejects.toThrow('room is not set');
	});

	describe('with calls that fail, and rooms that change', () => {
		const SERVER_URL = 'wss://example.test';

		afterEach(() => {
			vi.useRealTimers();
		});

		it('rejects only the call that failed, and runs the calls after it', async () => {
			vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
			const room = quietRoom();
			const failure = new Error('no route');
			vi.mocked(room.connect).mockRejectedValueOnce(failure);
			const { connect, disconnect } = effectScope().run(() => {
				return useSequentialRoomConnectDisconnect(room);
			})!;

			const first = connect(SERVER_URL, 'first');
			const second = disconnect(false);
			const third = connect(SERVER_URL, 'third');

			await expect(first).rejects.toBe(failure);
			await expect(second).resolves.toBeUndefined();
			await expect(third).resolves.toBeUndefined();
			expect(room.disconnect).toHaveBeenCalledExactlyOnceWith(false);
			expect(room.connect).toHaveBeenLastCalledWith(SERVER_URL, 'third');
		});

		it('names the call that has no room', async () => {
			const current = shallowRef<Room | undefined>(undefined);
			const { connect, disconnect } = effectScope().run(() => {
				return useSequentialRoomConnectDisconnect(current);
			})!;

			await expect(connect(SERVER_URL, 'token')).rejects.toThrow(
				'Called connect(), but the room is not set',
			);
			await expect(disconnect()).rejects.toThrow('Called disconnect(), but the room is not set');
		});

		it('uses the room that it has at the time of each call', async () => {
			const first = quietRoom();
			const second = quietRoom();
			const current = shallowRef<Room | undefined>(first);
			const { connect } = effectScope().run(() => useSequentialRoomConnectDisconnect(current))!;

			await connect(SERVER_URL, 'for-first');
			current.value = second;
			await nextTick();
			await connect(SERVER_URL, 'for-second');

			expect(first.connect).toHaveBeenCalledExactlyOnceWith(SERVER_URL, 'for-first');
			expect(second.connect).toHaveBeenCalledExactlyOnceWith(SERVER_URL, 'for-second');
		});

		it('ends the call that runs on the old room, and rejects the calls that wait for it', async () => {
			const first = quietRoom();
			const second = quietRoom();
			let finishConnect: (() => void) | undefined;
			vi.mocked(first.connect).mockImplementation(() => {
				return new Promise<void>((resolve) => {
					finishConnect = resolve;
				});
			});
			const current = shallowRef<Room | undefined>(first);
			const { connect, disconnect } = effectScope().run(() => {
				return useSequentialRoomConnectDisconnect(current);
			})!;
			const connected = connect(SERVER_URL, 'token');
			const waitingDisconnect = disconnect();
			const waitingConnect = connect(SERVER_URL, 'later');
			const answers = Promise.allSettled([waitingDisconnect, waitingConnect]);
			await vi.waitFor(() => {
				expect(finishConnect).toBeDefined();
			});

			current.value = second;
			await nextTick();

			const [disconnectAnswer, connectAnswer] = await answers;
			expect(disconnectAnswer).toMatchObject({
				status: 'rejected',
				reason: {
					name: 'AbortError',
					message: 'Called disconnect(), but the room changed before the call ran',
				},
			});
			expect(connectAnswer).toMatchObject({
				status: 'rejected',
				reason: {
					name: 'AbortError',
					message: 'Called connect(), but the room changed before the call ran',
				},
			});

			finishConnect?.();

			await expect(connected).resolves.toBeUndefined();
			expect(first.disconnect).not.toHaveBeenCalled();
			expect(first.connect).toHaveBeenCalledOnce();
			expect(second.connect).not.toHaveBeenCalled();
		});

		it('runs the calls of the new room after the call that still runs on the old room', async () => {
			const first = quietRoom();
			const second = quietRoom();
			let finishConnect: (() => void) | undefined;
			vi.mocked(first.connect).mockImplementation(() => {
				return new Promise<void>((resolve) => {
					finishConnect = resolve;
				});
			});
			const current = shallowRef<Room | undefined>(first);
			const { connect } = effectScope().run(() => useSequentialRoomConnectDisconnect(current))!;
			const onFirst = connect(SERVER_URL, 'for-first');
			await vi.waitFor(() => {
				expect(finishConnect).toBeDefined();
			});

			current.value = second;
			await nextTick();
			const onSecond = connect(SERVER_URL, 'for-second');
			await flushQueue();
			expect(second.connect).not.toHaveBeenCalled();

			finishConnect?.();

			await expect(onFirst).resolves.toBeUndefined();
			await expect(onSecond).resolves.toBeUndefined();
			expect(second.connect).toHaveBeenCalledExactlyOnceWith(SERVER_URL, 'for-second');
		});

		it('runs a call that was made for the new room right after the change', async () => {
			const second = quietRoom();
			const current = shallowRef<Room | undefined>(quietRoom());
			const { connect } = effectScope().run(() => useSequentialRoomConnectDisconnect(current))!;

			current.value = second;
			const onSecond = connect(SERVER_URL, 'for-second');

			await expect(onSecond).resolves.toBeUndefined();
			expect(second.connect).toHaveBeenCalledExactlyOnceWith(SERVER_URL, 'for-second');
		});

		it('rejects the call for the old room, and runs the one for the new room, when both wait', async () => {
			const first = quietRoom();
			const second = quietRoom();
			const current = shallowRef<Room | undefined>(first);
			const { connect, disconnect } = effectScope().run(() => {
				return useSequentialRoomConnectDisconnect(current);
			})!;

			const onFirst = disconnect();
			current.value = second;
			const onSecond = connect(SERVER_URL, 'for-second');

			await expect(onFirst).rejects.toMatchObject({
				name: 'AbortError',
				message: 'Called disconnect(), but the room changed before the call ran',
			});
			await expect(onSecond).resolves.toBeUndefined();
			expect(first.disconnect).not.toHaveBeenCalled();
			expect(second.connect).toHaveBeenCalledOnce();
		});

		it('rejects no call when the room changes while nothing waits', async () => {
			const current = shallowRef<Room | undefined>(quietRoom());
			const { connect } = effectScope().run(() => useSequentialRoomConnectDisconnect(current))!;
			await connect(SERVER_URL, 'done');

			current.value = quietRoom();
			await nextTick();

			await expect(connect(SERVER_URL, 'next')).resolves.toBeUndefined();
		});

		it('warns about a third call within 400 milliseconds, and not about slower calls', async () => {
			vi.useFakeTimers();
			const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
			const { connect, disconnect } = effectScope().run(() => {
				return useSequentialRoomConnectDisconnect(quietRoom());
			})!;

			await connect(SERVER_URL, 'token');
			await disconnect();
			vi.advanceTimersByTime(400);
			await connect(SERVER_URL, 'token');
			await disconnect();

			expect(warn).not.toHaveBeenCalled();

			vi.advanceTimersByTime(399);
			await connect(SERVER_URL, 'token');

			expect(warn).toHaveBeenCalledExactlyOnceWith(
				expect.stringContaining('more than 2 connects or disconnects in 400ms'),
			);
		});

		it('warns when the room changes a fourth time within a second', async () => {
			vi.useFakeTimers();
			const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
			const current = shallowRef<Room | undefined>(quietRoom());
			effectScope().run(() => useSequentialRoomConnectDisconnect(current));

			async function changeRoom(): Promise<void> {
				current.value = quietRoom();
				await nextTick();
			}

			await changeRoom();
			await changeRoom();
			await changeRoom();
			expect(warn).not.toHaveBeenCalled();

			await changeRoom();
			expect(warn).toHaveBeenCalledExactlyOnceWith(
				expect.stringContaining('the room changed more than 3 times in 1000ms'),
			);

			vi.advanceTimersByTime(1000);
			await changeRoom();
			expect(warn).toHaveBeenCalledOnce();
		});
	});
});

describe('useEvents typing', () => {
	it('types the handler from a room event', () => {
		const room = new Room();
		const handler = vi.fn((state: ConnectionState) => state);
		const scope = effectScope();
		scope.run(() => useEvents(room, RoomEvent.ConnectionStateChanged, handler));
		room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Connecting);
		expect(handler).toHaveBeenCalledWith(ConnectionState.Connecting);
		scope.stop();
	});
});
