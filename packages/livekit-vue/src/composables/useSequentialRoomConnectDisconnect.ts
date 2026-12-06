import { log } from '@livekit/components-core';
import { Mutex, type Room } from 'livekit-client';
import { toValue, watch, type MaybeRefOrGetter } from 'vue';

type ConnectArgs = Parameters<Room['connect']>;

type DisconnectArgs = Parameters<Room['disconnect']>;

interface ConnectRequest {
	readonly type: 'connect';
	readonly args: ConnectArgs;
}

interface DisconnectRequest {
	readonly type: 'disconnect';
	readonly args: DisconnectArgs;
}

type QueueRequest = ConnectRequest | DisconnectRequest;

interface QueueItem {
	readonly request: QueueRequest;
	readonly room: Room;
	readonly resolve: () => void;
	readonly reject: (error: unknown) => void;
}

export interface UseSequentialRoomConnectDisconnect {
	readonly connect: (...args: ConnectArgs) => Promise<void>;
	readonly disconnect: (...args: DisconnectArgs) => Promise<void>;
}

const CONNECT_DISCONNECT_WARNING_THRESHOLD_QUANTITY = 2;

const CONNECT_DISCONNECT_WARNING_THRESHOLD_MS = 400;

const ROOM_CHANGE_WARNING_THRESHOLD_QUANTITY = 3;

const ROOM_CHANGE_WARNING_THRESHOLD_MS = 1000;

function countWithin(times: Date[], now: Date, windowMs: number): number {
	const kept = times.filter((time) => now.getTime() - time.getTime() < windowMs);
	times.splice(0, times.length, ...kept);

	return kept.length;
}

async function executeRequest(room: Room, request: QueueRequest): Promise<void> {
	if (request.type === 'connect') {
		await room.connect(...request.args);

		return;
	}

	await room.disconnect(...request.args);
}

/** The error of a call that never ran, with the name that the platform gives to aborted work. */
function roomChangedError(request: QueueRequest): DOMException {
	return new DOMException(
		`Called ${request.type}(), but the room changed before the call ran`,
		'AbortError',
	);
}

async function runItem(item: QueueItem): Promise<void> {
	try {
		await executeRequest(item.room, item.request);
		item.resolve();
	} catch (error) {
		item.reject(error);
	}
}

/**
 * Runs the connects and the disconnects of a room one after the other, in the order of the calls.
 * When the room changes, the call that runs ends on the room before, and each call that waits for
 * that room rejects with an `AbortError`.
 */
export function useSequentialRoomConnectDisconnect(
	room: MaybeRefOrGetter<Room | undefined>,
): UseSequentialRoomConnectDisconnect {
	const lock = new Mutex();
	const roomChangeTimes: Date[] = [];
	const enqueueTimes: Date[] = [];
	let queue: QueueItem[] = [];

	async function drainQueue(): Promise<void> {
		const item = queue.shift();

		if (item === undefined) {
			return;
		}

		await runItem(item);
		await drainQueue();
	}

	async function processQueue(): Promise<void> {
		const unlock = await lock.lock();

		try {
			await drainQueue();
		} finally {
			unlock();
		}
	}

	function enqueue(request: QueueRequest): Promise<void> {
		const current = toValue(room);

		if (current === undefined) {
			return Promise.reject(new Error(`Called ${request.type}(), but the room is not set`));
		}

		const now = new Date();
		enqueueTimes.push(now);

		if (
			countWithin(enqueueTimes, now, CONNECT_DISCONNECT_WARNING_THRESHOLD_MS) >
			CONNECT_DISCONNECT_WARNING_THRESHOLD_QUANTITY
		) {
			log.warn(
				`useSequentialRoomConnectDisconnect: more than ${CONNECT_DISCONNECT_WARNING_THRESHOLD_QUANTITY} connects or disconnects in ${CONNECT_DISCONNECT_WARNING_THRESHOLD_MS}ms. A watcher that fires on every change can cause this.`,
			);
		}

		return new Promise<void>((resolve, reject) => {
			queue.push({ request, room: current, resolve, reject });
			processQueue().catch((error: unknown) => {
				log.error('useSequentialRoomConnectDisconnect: failed to process the queue', error);
			});
		});
	}

	function connect(...args: ConnectArgs): Promise<void> {
		return enqueue({ type: 'connect', args });
	}

	function disconnect(...args: DisconnectArgs): Promise<void> {
		return enqueue({ type: 'disconnect', args });
	}

	watch(
		() => toValue(room),
		(current) => {
			// The calls that wait for a room before never run, so their callers get an answer here.
			// A call for the new room can wait already: one that was made right after the change.
			const waiting = queue;

			queue = waiting.filter((item) => item.room === current);

			for (const item of waiting) {
				if (item.room !== current) {
					item.reject(roomChangedError(item.request));
				}
			}

			const now = new Date();
			roomChangeTimes.push(now);

			if (
				countWithin(roomChangeTimes, now, ROOM_CHANGE_WARNING_THRESHOLD_MS) >
				ROOM_CHANGE_WARNING_THRESHOLD_QUANTITY
			) {
				log.warn(
					`useSequentialRoomConnectDisconnect: the room changed more than ${ROOM_CHANGE_WARNING_THRESHOLD_QUANTITY} times in ${ROOM_CHANGE_WARNING_THRESHOLD_MS}ms.`,
				);
			}
		},
	);

	const result: UseSequentialRoomConnectDisconnect = {
		connect,
		disconnect,
	};

	return result;
}
