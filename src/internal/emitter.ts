type Listener = (...args: never[]) => void;

/** The events of an emitter, keyed by name, as listener signatures. */
export type EventMap = Record<string, Listener>;

/**
 * A minimal typed event emitter, so the session layer needs no Node `events` polyfill.
 *
 * It follows the Node API for the methods the library uses: `on`, `off`, `once` and `emit`.
 */
export class TypedEmitter<Events extends EventMap> {
  /** Type only: carries the event map, so `useEvents` can read it from an emitter. */
  declare readonly events?: Events;

  private readonly listeners = new Map<keyof Events, Set<Listener>>();

  on<E extends keyof Events>(event: E, listener: Events[E]): this {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener);
    return this;
  }

  off<E extends keyof Events>(event: E, listener: Events[E]): this {
    this.listeners.get(event)?.delete(listener);
    return this;
  }

  once<E extends keyof Events>(event: E, listener: Events[E]): this {
    const wrapper = ((...args: Parameters<Events[E]>) => {
      this.off(event, wrapper);
      (listener as (...a: Parameters<Events[E]>) => void)(...args);
    }) as Events[E];
    return this.on(event, wrapper);
  }

  emit<E extends keyof Events>(event: E, ...args: Parameters<Events[E]>): boolean {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return false;
    // Copy, so a listener that removes itself does not skip the next one.
    for (const listener of Array.from(set)) {
      (listener as (...a: Parameters<Events[E]>) => void)(...args);
    }
    return true;
  }

  removeAllListeners(event?: keyof Events): this {
    if (event === undefined) this.listeners.clear();
    else this.listeners.delete(event);
    return this;
  }
}
