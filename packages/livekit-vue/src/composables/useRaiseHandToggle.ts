import { log } from '@livekit/components-core';
import { ParticipantEvent, type LocalParticipant, type Room } from 'livekit-client';
import {
	computed,
	getCurrentScope,
	onScopeDispose,
	ref,
	watchEffect,
	type ComputedRef,
	type Ref,
} from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';
import { usePermissionsOf } from '#/internal/permissions.ts';
import {
	nextRaisedHandAt,
	RAISED_HAND_ATTRIBUTE,
	useRaisedHandAtOf,
} from '#/internal/raised-hands.ts';

/** How long the local participant speaks before their hand goes down, in milliseconds. */
export const DEFAULT_LOWER_HAND_AFTER_SPEAKING = 4000;

/** A shorter silence is a pause between two words, and does not count as the end of speaking. */
const SPEAKING_PAUSE = 1000;

export interface UseRaiseHandToggleProps {
	readonly room?: Room;
	/**
	 * Lowers the hand after the local participant speaks for this long, in milliseconds. `0` keeps
	 * the hand up.
	 */
	readonly lowerAfterSpeaking?: number;
	/** Called when the server does not accept the change, or does not answer. */
	readonly onError?: (error: unknown) => void;
}

export interface UseRaiseHandToggle {
	/** Whether the hand is up. While a change is pending, the state that it leads to. */
	readonly isRaised: ComputedRef<boolean>;
	readonly isPending: Readonly<Ref<boolean>>;
	/** Whether the token lets the local participant change their attributes. */
	readonly canRaise: ComputedRef<boolean>;
	readonly raise: () => Promise<void>;
	readonly lower: () => Promise<void>;
	readonly toggle: () => Promise<void>;
}

/** Raises and lowers the hand of the local participant. */
export function useRaiseHandToggle(props: UseRaiseHandToggleProps = {}): UseRaiseHandToggle {
	const room = useEnsureRoomContext(props.room);
	const target = ref<boolean | undefined>(undefined);
	let speakingTimer: ReturnType<typeof setTimeout> | undefined;
	let pauseTimer: ReturnType<typeof setTimeout> | undefined;

	function localParticipant(): LocalParticipant {
		return room.value.localParticipant;
	}

	const raisedAt = useRaisedHandAtOf(localParticipant);
	const permissions = usePermissionsOf(localParticipant);

	const isPending = computed<boolean>(() => {
		return target.value !== undefined;
	});

	const isRaised = computed<boolean>(() => {
		return target.value ?? raisedAt.value !== undefined;
	});

	const canRaise = computed<boolean>(() => {
		return permissions.value?.canUpdateMetadata === true;
	});

	async function set(raised: boolean): Promise<void> {
		if (isPending.value || isRaised.value === raised) {
			return;
		}

		target.value = raised;

		try {
			await localParticipant().setAttributes({
				[RAISED_HAND_ATTRIBUTE]: raised ? `${nextRaisedHandAt(room.value)}` : '',
			});
		} catch (error) {
			log.error('Failed to change the raised hand:', error);
			props.onError?.(error);
		} finally {
			target.value = undefined;
		}
	}

	async function raise(): Promise<void> {
		await set(true);
	}

	async function lower(): Promise<void> {
		await set(false);
	}

	async function toggle(): Promise<void> {
		await set(!isRaised.value);
	}

	function stopTimers(): void {
		clearTimeout(speakingTimer);
		clearTimeout(pauseTimer);
		speakingTimer = undefined;
		pauseTimer = undefined;
	}

	function followSpeaking(isSpeaking: boolean): void {
		const duration = props.lowerAfterSpeaking ?? DEFAULT_LOWER_HAND_AFTER_SPEAKING;

		clearTimeout(pauseTimer);
		pauseTimer = undefined;

		if (!isSpeaking) {
			pauseTimer = speakingTimer === undefined ? undefined : setTimeout(stopTimers, SPEAKING_PAUSE);
		} else if (duration > 0) {
			speakingTimer ??= setTimeout(() => {
				stopTimers();
				lower().catch((error: unknown) => {
					log.error('Failed to lower the raised hand:', error);
				});
			}, duration);
		}
	}

	watchEffect((onCleanup) => {
		const participant = localParticipant();

		if (raisedAt.value === undefined) {
			return;
		}

		followSpeaking(participant.isSpeaking);
		participant.on(ParticipantEvent.IsSpeakingChanged, followSpeaking);

		onCleanup(() => {
			participant.off(ParticipantEvent.IsSpeakingChanged, followSpeaking);
			stopTimers();
		});
	});

	if (getCurrentScope() !== undefined) {
		onScopeDispose(stopTimers);
	}

	const result: UseRaiseHandToggle = {
		isRaised,
		isPending,
		canRaise,
		raise,
		lower,
		toggle,
	};

	return result;
}
