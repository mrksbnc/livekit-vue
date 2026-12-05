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

import type { EventMap, TypedEmitter } from '#/internal/emitter.ts';

export interface InternalEmitterHolder<Events extends EventMap<Events>> {
	readonly internal: {
		readonly emitter: TypedEmitter<Events>;
	};
}

export type EmitterTarget<Events extends EventMap<Events>> =
	| TypedEmitter<Events>
	| InternalEmitterHolder<Events>;

export interface UseEvents {
	readonly stop: WatchStopHandle;
}

interface Listening {
	on(event: string, listener: (...args: never[]) => void): unknown;
	off(event: string, listener: (...args: never[]) => void): unknown;
}

interface InternalListening {
	readonly internal: {
		readonly emitter: Listening;
	};
}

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
export function useEvents<Events extends EventMap<Events>, E extends keyof Events>(
	target: MaybeRefOrGetter<EmitterTarget<Events> | null | undefined>,
	event: E,
	handler: Events[E],
): UseEvents;
export function useEvents(
	target: MaybeRefOrGetter<Listening | InternalListening | null | undefined>,
	event: string,
	handler: (...args: never[]) => void,
): UseEvents {
	const stop = watch(
		() => {
			const value = toValue(target);

			if (value === null || value === undefined) {
				return null;
			}

			return 'internal' in value ? value.internal.emitter : value;
		},
		(emitter, _previous, onCleanup) => {
			if (emitter === null) {
				return;
			}

			emitter.on(event, handler);

			onCleanup(() => {
				emitter.off(event, handler);
			});
		},
		{ immediate: true },
	);

	if (getCurrentScope() !== undefined) {
		onScopeDispose(stop);
	}

	const events: UseEvents = {
		stop,
	};

	return events;
}
