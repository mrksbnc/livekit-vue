import { ConnectionState, RoomEvent, type Room } from 'livekit-client';
import {
	computed,
	onScopeDispose,
	shallowRef,
	toValue,
	watch,
	type ComputedRef,
	type MaybeRefOrGetter,
	type ShallowRef,
} from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

import { useEvents } from './useEvents.ts';

export interface UseCallDurationProps {
	readonly room?: Room;
	/** When the call started, as a date or in milliseconds. Default: the time you joined. */
	readonly startedAt?: MaybeRefOrGetter<Date | number | undefined>;
}

export interface UseCallDuration {
	/** When the call started, in milliseconds. `undefined` while the room is not connected. */
	readonly startedAt: ComputedRef<number | undefined>;
	/** The whole seconds since the call started. */
	readonly seconds: Readonly<ShallowRef<number>>;
	/** The duration as `HH:MM:SS`. */
	readonly text: ComputedRef<string>;
}

const SECOND = 1000;
const MINUTE_SECONDS = 60;
const HOUR_SECONDS = 3600;

/** Formats seconds as `HH:MM:SS`. The hours go past 24. */
export function formatCallDuration(seconds: number): string {
	const total = Math.max(0, Math.floor(seconds));
	const parts = [
		Math.floor(total / HOUR_SECONDS),
		Math.floor((total % HOUR_SECONDS) / MINUTE_SECONDS),
		total % MINUTE_SECONDS,
	];

	return parts.map((part) => part.toString().padStart(2, '0')).join(':');
}

/** The time the server let you in, or now when there is none or the clocks differ. */
function joinTime(room: Room): number {
	const now = Date.now();
	const joinedAt = room.localParticipant.joinedAt?.getTime() ?? 0;

	return joinedAt > 0 && joinedAt < now ? joinedAt : now;
}

/**
 * Counts the seconds of the call. It starts when the room connects, keeps counting while the room
 * reconnects, and goes back to zero when the room disconnects.
 */
export function useCallDuration(props: UseCallDurationProps = {}): UseCallDuration {
	const room = useEnsureRoomContext(props.room);
	const joinedAt = shallowRef<number>();
	const seconds = shallowRef<number>(0);
	let timer: ReturnType<typeof setTimeout> | undefined;

	const startedAt = computed<number | undefined>(() => {
		const start = toValue(props.startedAt);

		return joinedAt.value === undefined || start === undefined ? joinedAt.value : Number(start);
	});

	const text = computed<string>(() => formatCallDuration(seconds.value));

	function tick(): void {
		clearTimeout(timer);

		if (startedAt.value === undefined) {
			seconds.value = 0;

			return;
		}

		const elapsed = Date.now() - startedAt.value;

		seconds.value = Math.max(0, Math.floor(elapsed / SECOND));
		timer = setTimeout(tick, SECOND - (Math.max(0, elapsed) % SECOND));
	}

	watch(
		room,
		(current) => {
			joinedAt.value = current.state === ConnectionState.Connected ? joinTime(current) : undefined;
		},
		{ immediate: true },
	);

	useEvents(room, RoomEvent.ConnectionStateChanged, (state) => {
		if (state === ConnectionState.Connected) {
			joinedAt.value ??= Date.now();
		} else if (state === ConnectionState.Disconnected) {
			joinedAt.value = undefined;
		}
	});

	watch(startedAt, tick, { immediate: true });

	onScopeDispose(() => {
		clearTimeout(timer);
	});

	const result: UseCallDuration = {
		startedAt,
		seconds,
		text,
	};

	return result;
}
