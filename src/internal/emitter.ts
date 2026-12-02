type Listener = (...args: never[]) => void;

export type EventMap = Record<string, Listener>;

export class TypedEmitter<Events extends EventMap> {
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
