import { useEventListener } from '@vueuse/core';

type Listener = (...args: never[]) => void;

export type EventMap<Events> = { readonly [K in keyof Events]: Listener };

export class TypedEmitter<Events extends EventMap<Events>> {
	declare public readonly events?: Events;

	private readonly listeners = new Map<keyof Events, Set<Listener>>();

	private readonly onceListeners = new WeakSet<Listener>();

	public on<E extends keyof Events>(event: E, listener: Events[E]): this {
		const set = this.listeners.get(event) ?? new Set<Listener>();

		set.add(listener);
		this.listeners.set(event, set);

		return this;
	}

	public off<E extends keyof Events>(event: E, listener: Events[E]): this {
		this.listeners.get(event)?.delete(listener);

		return this;
	}

	public once<E extends keyof Events>(event: E, listener: Events[E]): this {
		this.onceListeners.add(listener);

		return this.on(event, listener);
	}

	public emit<E extends keyof Events>(event: E, ...args: Parameters<Events[E]>): boolean {
		const set = this.listeners.get(event);

		if (set === undefined || set.size === 0) {
			return false;
		}

		for (const listener of Array.from(set)) {
			if (this.onceListeners.has(listener)) {
				set.delete(listener);
			}

			Reflect.apply(listener, undefined, args);
		}

		return true;
	}

	public removeAllListeners(event?: keyof Events): this {
		if (event === undefined) {
			this.listeners.clear();
		} else {
			this.listeners.delete(event);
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
