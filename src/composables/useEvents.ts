import type { EventMap, TypedEmitter } from '@/internal/emitter';
import type {
  Participant,
  ParticipantEventCallbacks,
  Room,
  RoomEventCallbacks,
} from 'livekit-client';
import {
  getCurrentScope,
  onScopeDispose,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type WatchStopHandle,
} from 'vue';

/** An emitter of this library, or an object such as a session that keeps one under `internal`. */
export type EmitterTarget<Events extends EventMap> =
  TypedEmitter<Events> | { internal: { emitter: TypedEmitter<Events> } };

export type UseEvents = {
  /** Stops listening before the scope ends. */
  stop: WatchStopHandle;
};

type Listening = {
  on(event: string, listener: (...args: never[]) => void): unknown;
  off(event: string, listener: (...args: never[]) => void): unknown;
};

/**
 * Listens to an event on a room, a participant, or an emitter of this library, such as a
 * session's, for as long as the calling scope lives.
 *
 * It listens again when `target` resolves to another emitter, and stops when it resolves to
 * nothing.
 *
 * @example
 * ```ts
 * const session = useSessionContext();
 * useEvents(session, SessionEvent.MediaDevicesError, (error) => console.error(error));
 * ```
 */
export function useEvents<E extends keyof RoomEventCallbacks>(
  target: MaybeRefOrGetter<Room | null | undefined>,
  event: E,
  handler: RoomEventCallbacks[E],
): UseEvents;
export function useEvents<E extends keyof ParticipantEventCallbacks>(
  target: MaybeRefOrGetter<Participant | null | undefined>,
  event: E,
  handler: ParticipantEventCallbacks[E],
): UseEvents;
export function useEvents<Events extends EventMap, E extends keyof Events>(
  target: MaybeRefOrGetter<EmitterTarget<Events> | null | undefined>,
  event: E,
  handler: Events[E],
): UseEvents;
export function useEvents(
  target: MaybeRefOrGetter<Listening | { internal: { emitter: Listening } } | null | undefined>,
  event: string,
  handler: (...args: never[]) => void,
): UseEvents {
  const stop = watch(
    () => {
      const value = toValue(target);
      if (!value) return null;
      return 'internal' in value ? value.internal.emitter : value;
    },
    (emitter, _previous, onCleanup) => {
      if (!emitter) return;
      emitter.on(event, handler);
      onCleanup(() => emitter.off(event, handler));
    },
    { immediate: true },
  );

  if (getCurrentScope()) onScopeDispose(stop);

  return { stop };
}
