import { RoomEvent, type RemoteParticipant, type Room } from 'livekit-client';
import { getCurrentScope, onScopeDispose, shallowRef, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

import { useEvents } from './useEvents.ts';

export const PARTICIPANT_NOTICE_KIND = {
	JOINED: 'joined',
	LEFT: 'left',
} as const;

export type ParticipantNoticeKind =
	(typeof PARTICIPANT_NOTICE_KIND)[keyof typeof PARTICIPANT_NOTICE_KIND];

export interface ParticipantNotice {
	readonly id: string;
	readonly kind: ParticipantNoticeKind;
	readonly participant: RemoteParticipant;
	/** The name of the participant, or its identity when it has no name. */
	readonly name: string;
	readonly at: Date;
}

export interface UseParticipantNoticesProps {
	readonly room?: Room;
	/**
	 * How long a notice stays, in milliseconds. `0` keeps it until `dismiss`. A change counts
	 * for the notices that come after it.
	 */
	readonly duration?: number;
	/**
	 * The most notices at a time. A new one pushes the oldest out. A change counts when the next
	 * notice comes.
	 */
	readonly max?: number;
	/** Called for every new notice, for an app that shows them elsewhere. */
	readonly onNotice?: (notice: ParticipantNotice) => void;
}

export interface UseParticipantNotices {
	/** The current notices, the oldest first. */
	readonly notices: Readonly<ShallowRef<readonly ParticipantNotice[]>>;
	readonly dismiss: (id: string) => void;
	readonly clear: () => void;
}

export const DEFAULT_PARTICIPANT_NOTICE_DURATION = 4000;

export const DEFAULT_PARTICIPANT_NOTICE_MAX = 3;

/**
 * Collects a notice when a remote participant joins or leaves the room. Each notice goes away
 * after `duration`. The local participant never gets one.
 */
export function useParticipantNotices(
	props: UseParticipantNoticesProps = {},
): UseParticipantNotices {
	const room = useEnsureRoomContext(props.room);
	const notices = shallowRef<readonly ParticipantNotice[]>([]);
	const timers = new Map<string, ReturnType<typeof setTimeout>>();
	let counter = 0;

	function dismiss(id: string): void {
		const timer = timers.get(id);

		if (timer !== undefined) {
			clearTimeout(timer);
			timers.delete(id);
		}

		notices.value = notices.value.filter((notice) => notice.id !== id);
	}

	function clear(): void {
		for (const timer of timers.values()) {
			clearTimeout(timer);
		}

		timers.clear();
		notices.value = [];
	}

	function push(kind: ParticipantNoticeKind, participant: RemoteParticipant): void {
		counter += 1;

		// Read for each notice, and not once at the setup: the two can change.
		const duration = props.duration ?? DEFAULT_PARTICIPANT_NOTICE_DURATION;
		const max = Math.max(1, props.max ?? DEFAULT_PARTICIPANT_NOTICE_MAX);
		const notice: ParticipantNotice = {
			id: `${kind}-${participant.identity}-${counter}`,
			kind,
			participant,
			name:
				participant.name === undefined || participant.name === ''
					? participant.identity
					: participant.name,
			at: new Date(),
		};
		const overflow = notices.value.length - (max - 1);

		for (const dropped of notices.value.slice(0, Math.max(0, overflow))) {
			dismiss(dropped.id);
		}

		notices.value = [...notices.value, notice];

		if (duration > 0) {
			timers.set(
				notice.id,
				setTimeout(() => {
					dismiss(notice.id);
				}, duration),
			);
		}

		props.onNotice?.(notice);
	}

	useEvents(room, RoomEvent.ParticipantConnected, (participant) => {
		push(PARTICIPANT_NOTICE_KIND.JOINED, participant);
	});

	useEvents(room, RoomEvent.ParticipantDisconnected, (participant) => {
		push(PARTICIPANT_NOTICE_KIND.LEFT, participant);
	});

	// The room disconnects everyone at once when you leave, so those notices would only flash.
	useEvents(room, RoomEvent.Disconnected, () => {
		clear();
	});

	if (getCurrentScope() !== undefined) {
		onScopeDispose(clear);
	}

	const result: UseParticipantNotices = {
		notices,
		dismiss,
		clear,
	};

	return result;
}
