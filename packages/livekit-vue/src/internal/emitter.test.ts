import { describe, expect, it, vi } from 'vitest';

import { TypedEmitter, waitForValue } from '#/internal/emitter.ts';

interface Events {
	readonly message: (text: string, from: string) => void;
	readonly closed: () => void;
}

/** A source of numbers that says how many listeners it has. */
function createSource(): {
	readonly subscribe: (listener: (value: number) => void) => () => void;
	readonly send: (value: number) => void;
	readonly listenerCount: () => number;
} {
	const listeners = new Set<(value: number) => void>();

	return {
		subscribe: (listener) => {
			listeners.add(listener);

			return () => {
				listeners.delete(listener);
			};
		},
		send: (value) => {
			for (const listener of Array.from(listeners)) {
				listener(value);
			}
		},
		listenerCount: () => listeners.size,
	};
}

function isEven(value: number): boolean {
	return value % 2 === 0;
}

describe('TypedEmitter', () => {
	it('calls the listeners of an event in the order they were added, with its arguments', () => {
		const emitter = new TypedEmitter<Events>();
		const order: string[] = [];
		emitter
			.on('message', (text, from) => order.push(`first: ${text} from ${from}`))
			.on('message', (text) => order.push(`second: ${text}`))
			.on('closed', () => order.push('closed'));

		expect(emitter.emit('message', 'hello', 'ada')).toBe(true);
		expect(order).toEqual(['first: hello from ada', 'second: hello']);
	});

	it('says that an event had no listener', () => {
		const emitter = new TypedEmitter<Events>();
		const listener = vi.fn();

		expect(emitter.emit('closed')).toBe(false);

		emitter.on('closed', listener).off('closed', listener);

		expect(emitter.emit('closed')).toBe(false);
		expect(listener).not.toHaveBeenCalled();
	});

	it('calls a listener once for an emit, also when it was added twice', () => {
		const emitter = new TypedEmitter<Events>();
		const listener = vi.fn();
		emitter.on('closed', listener).on('closed', listener);

		emitter.emit('closed');

		expect(listener).toHaveBeenCalledOnce();
	});

	it('removes only the listener and the event that off names', () => {
		const emitter = new TypedEmitter<Events>();
		const kept = vi.fn();
		const removed = vi.fn();
		emitter.on('closed', kept).on('closed', removed).on('message', removed);

		emitter.off('closed', removed).off('closed', vi.fn());
		emitter.emit('closed');
		emitter.emit('message', 'hello', 'ada');

		expect(kept).toHaveBeenCalledOnce();
		expect(removed).toHaveBeenCalledExactlyOnceWith('hello', 'ada');
	});

	it('calls a listener of once for the next emit only', () => {
		const emitter = new TypedEmitter<Events>();
		const once = vi.fn();
		const always = vi.fn();
		emitter.once('closed', once).on('closed', always);

		emitter.emit('closed');
		emitter.emit('closed');

		expect(once).toHaveBeenCalledOnce();
		expect(always).toHaveBeenCalledTimes(2);
	});

	it('removes a listener of once before it calls it, so that it can emit again', () => {
		const emitter = new TypedEmitter<Events>();
		const calls: string[] = [];
		emitter.once('closed', () => {
			calls.push('closed');
			emitter.emit('closed');
		});

		emitter.emit('closed');

		expect(calls).toEqual(['closed']);
	});

	it('keeps a listener that on adds again after once', () => {
		const emitter = new TypedEmitter<Events>();
		const listener = vi.fn();
		emitter.once('closed', listener);
		emitter.emit('closed');

		emitter.on('closed', listener);
		emitter.emit('closed');
		emitter.emit('closed');

		expect(listener).toHaveBeenCalledTimes(3);
	});

	it('keeps a listener of once that on adds before the emit', () => {
		const emitter = new TypedEmitter<Events>();
		const listener = vi.fn();
		emitter.once('closed', listener).on('closed', listener);

		emitter.emit('closed');
		emitter.emit('closed');

		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('keeps a listener of on that once adds again', () => {
		const emitter = new TypedEmitter<Events>();
		const listener = vi.fn();
		emitter.on('closed', listener).once('closed', listener);

		emitter.emit('closed');
		emitter.emit('closed');

		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('removes a listener of once from its own event only', () => {
		const emitter = new TypedEmitter<{ opened: () => void; closed: () => void }>();
		const listener = vi.fn();
		emitter.once('opened', listener).on('closed', listener);

		emitter.emit('opened');
		emitter.emit('closed');
		emitter.emit('closed');
		emitter.emit('opened');

		expect(listener).toHaveBeenCalledTimes(3);
	});

	it('forgets a listener of once that off removes', () => {
		const emitter = new TypedEmitter<Events>();
		const listener = vi.fn();
		emitter.once('closed', listener).off('closed', listener).on('closed', listener);

		emitter.emit('closed');
		emitter.emit('closed');

		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('forgets the listeners of once that removeAllListeners removes', () => {
		const emitter = new TypedEmitter<Events>();
		const listener = vi.fn();
		emitter.once('closed', listener).removeAllListeners('closed').on('closed', listener);

		emitter.emit('closed');
		emitter.emit('closed');

		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('calls each listener that the event had when the emit began', () => {
		const emitter = new TypedEmitter<Events>();
		const late = vi.fn();
		const second = vi.fn();
		emitter
			.on('closed', () => {
				emitter.off('closed', second);
				emitter.on('closed', late);
			})
			.on('closed', second);

		emitter.emit('closed');

		expect(second).toHaveBeenCalledOnce();
		expect(late).not.toHaveBeenCalled();

		emitter.emit('closed');

		expect(second).toHaveBeenCalledOnce();
		expect(late).toHaveBeenCalledOnce();
	});

	it('removes all listeners of one event, or of every event', () => {
		const emitter = new TypedEmitter<Events>();
		const onMessage = vi.fn();
		const onClosed = vi.fn();
		emitter.on('message', onMessage).on('closed', onClosed);

		expect(emitter.removeAllListeners('message')).toBe(emitter);
		expect(emitter.emit('message', 'hello', 'ada')).toBe(false);
		expect(emitter.emit('closed')).toBe(true);

		emitter.on('message', onMessage).removeAllListeners();

		expect(emitter.emit('message', 'hello', 'ada')).toBe(false);
		expect(emitter.emit('closed')).toBe(false);
		expect(onMessage).not.toHaveBeenCalled();
		expect(onClosed).toHaveBeenCalledOnce();
	});
});

describe('waitForValue', () => {
	it('resolves with the first value that it accepts, and then listens no more', async () => {
		const source = createSource();
		const waiting = waitForValue(source.subscribe, isEven, 'aborted');

		source.send(1);
		source.send(3);
		expect(source.listenerCount()).toBe(1);

		source.send(4);
		source.send(6);

		await expect(waiting).resolves.toBe(4);
		expect(source.listenerCount()).toBe(0);
	});

	it('rejects at once, and listens to nothing, when the signal was aborted before', async () => {
		const source = createSource();
		const subscribe = vi.fn(source.subscribe);

		await expect(
			waitForValue(subscribe, isEven, 'the wait was aborted', AbortSignal.abort()),
		).rejects.toThrow('the wait was aborted');
		expect(subscribe).not.toHaveBeenCalled();
	});

	it('rejects when the signal aborts, and then listens no more', async () => {
		const source = createSource();
		const controller = new AbortController();
		const waiting = waitForValue(
			source.subscribe,
			isEven,
			'the wait was aborted',
			controller.signal,
		);

		source.send(1);
		controller.abort();

		await expect(waiting).rejects.toThrow('the wait was aborted');
		expect(source.listenerCount()).toBe(0);
	});

	it('keeps its value when the signal aborts after it', async () => {
		const source = createSource();
		const controller = new AbortController();
		const waiting = waitForValue(
			source.subscribe,
			isEven,
			'the wait was aborted',
			controller.signal,
		);

		source.send(2);
		controller.abort();

		await expect(waiting).resolves.toBe(2);
	});

	it('waits with a signal that never aborts', async () => {
		const source = createSource();
		const waiting = waitForValue(
			source.subscribe,
			isEven,
			'the wait was aborted',
			new AbortController().signal,
		);

		source.send(8);

		await expect(waiting).resolves.toBe(8);
	});
});
