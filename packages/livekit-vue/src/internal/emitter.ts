import { useEventListener } from '@vueuse/core';

type Listener = (...args: never[]) => void;

export type EventMap<Events> = { readonly [K in keyof Events]: Listener };

export class TypedEmitter<Events extends EventMap<Events>> {
	declare public readonly events?: Events;

	private readonly listeners = new Map<keyof Events, Set<Listener>>();

	/** The listeners of each event that `once` added. An emit removes them. */
	private readonly onceListeners = new Map<keyof Events, Set<Listener>>();

	/** Adds a listener that stays until `off`, also when `once` added it before. */
	public on<E extends keyof Events>(event: E, listener: Events[E]): this {
		const set = this.listeners.get(event) ?? new Set<Listener>();

		set.add(listener);
		this.listeners.set(event, set);
		this.onceListeners.get(event)?.delete(listener);

		return this;
	}

	public off<E extends keyof Events>(event: E, listener: Events[E]): this {
		this.listeners.get(event)?.delete(listener);
		this.onceListeners.get(event)?.delete(listener);

		return this;
	}

	/** Adds a listener for the next emit of the event. A listener that the event has stays as it is. */
	public once<E extends keyof Events>(event: E, listener: Events[E]): this {
		const set = this.listeners.get(event) ?? new Set<Listener>();

		if (set.has(listener)) {
			return this;
		}

		const once = this.onceListeners.get(event) ?? new Set<Listener>();

		set.add(listener);
		this.listeners.set(event, set);
		once.add(listener);
		this.onceListeners.set(event, once);

		return this;
	}

	public emit<E extends keyof Events>(event: E, ...args: Parameters<Events[E]>): boolean {
		const set = this.listeners.get(event);

		if (set === undefined || set.size === 0) {
			return false;
		}

		const once = this.onceListeners.get(event);

		for (const listener of Array.from(set)) {
			if (once?.delete(listener) === true) {
				set.delete(listener);
			}

			Reflect.apply(listener, undefined, args);
		}

		return true;
	}

	public removeAllListeners(event?: keyof Events): this {
		if (event === undefined) {
			this.listeners.clear();
			this.onceListeners.clear();
		} else {
			this.listeners.delete(event);
			this.onceListeners.delete(event);
		}

		return this;
	}
}

export function waitForValue<T, U extends T>(
	subscribe: (listener: (value: T) => void) => () => void,
	accept: (value: T) => value is U,
	abortMessage: string,
	signal?: AbortSignal,
): Promise<U>;
export function waitForValue<T>(
	subscribe: (listener: (value: T) => void) => () => void,
	accept: (value: T) => boolean,
	abortMessage: string,
	signal?: AbortSignal,
): Promise<T>;
export function waitForValue<T>(
	subscribe: (listener: (value: T) => void) => () => void,
	accept: (value: T) => boolean,
	abortMessage: string,
	signal?: AbortSignal,
): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		if (signal?.aborted === true) {
			reject(new Error(abortMessage));

			return;
		}

		const stops: (() => void)[] = [];

		function cleanup(): void {
			for (const stop of stops.splice(0)) {
				stop();
			}
		}

		function onAbort(): void {
			cleanup();
			reject(new Error(abortMessage));
		}

		function onValue(value: T): void {
			if (!accept(value)) {
				return;
			}

			cleanup();
			resolve(value);
		}

		stops.push(subscribe(onValue));

		if (signal !== undefined) {
			stops.push(useEventListener(signal, 'abort', onAbort));
		}
	});
}
