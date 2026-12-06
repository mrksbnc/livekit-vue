import type { RemoteAudioTrack, Room } from 'livekit-client';
import { computed, ref, type Ref, type WritableComputedRef } from 'vue';

import { useMaybeRoomContext } from '#/context/room.context.ts';

export interface UseAudioOutputProps {
	/** The room to control. Defaults to the room of the context. */
	readonly room?: Room;
}

export interface UseAudioOutput {
	/** Whether the room plays the audio of the other participants. */
	readonly enabled: WritableComputedRef<boolean>;
	/** Whether the browser can pick the speaker that plays the audio (`setSinkId`). */
	readonly canSelectDevice: boolean;
	readonly setEnabled: (enabled: boolean) => void;
	readonly toggle: () => void;
}

const enabledByRoom = new WeakMap<Room, Ref<boolean>>();

/** The output state of a room, which every audio track of the room follows. */
export function getAudioOutputState(room: Room): Ref<boolean> {
	let enabled = enabledByRoom.get(room);

	if (enabled === undefined) {
		enabled = ref<boolean>(true);
		enabledByRoom.set(room, enabled);
	}

	return enabled;
}

const silencedTracks = new WeakSet<RemoteAudioTrack>();

/**
 * Silences a track for the output state of its room. The track is remembered, so that it gets
 * its volume back also when the component that silenced it is gone by then.
 */
export function silenceForOutput(track: RemoteAudioTrack): void {
	track.setVolume(0);
	silencedTracks.add(track);
}

/** Whether the output state silenced the track. The track is forgotten with the answer. */
export function wasSilencedForOutput(track: RemoteAudioTrack): boolean {
	return silencedTracks.delete(track);
}

export function supportsAudioOutputSelection(): boolean {
	return typeof HTMLAudioElement !== 'undefined' && 'setSinkId' in HTMLAudioElement.prototype;
}

/**
 * Mutes and unmutes the audio that a room plays, without unsubscribing from it. Every
 * `AudioTrack` of the room follows the state, so `RoomAudioRenderer`, `VideoConference` and
 * `AudioConference` go quiet together. Without a room, the state is local to the caller.
 */
export function useAudioOutput(props: UseAudioOutputProps = {}): UseAudioOutput {
	const context = useMaybeRoomContext();
	const local = ref<boolean>(true);

	const state = computed<Ref<boolean>>(() => {
		const room = props.room ?? context?.value;

		return room === undefined ? local : getAudioOutputState(room);
	});

	const enabled = computed<boolean>({
		get: () => state.value.value,
		set: (value) => {
			state.value.value = value;
		},
	});

	function setEnabled(value: boolean): void {
		enabled.value = value;
	}

	function toggle(): void {
		enabled.value = !enabled.value;
	}

	const output: UseAudioOutput = {
		enabled,
		canSelectDevice: supportsAudioOutputSelection(),
		setEnabled,
		toggle,
	};

	return output;
}
