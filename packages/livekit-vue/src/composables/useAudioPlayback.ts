import { log, roomAudioPlaybackAllowedObservable } from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseAudioPlayback {
	readonly canPlayAudio: Ref<boolean>;
	readonly startAudio: () => Promise<void>;
}

export interface UseAudioPlaybackProps {
	readonly room?: Room;
}

export function useAudioPlayback(props: UseAudioPlaybackProps): UseAudioPlayback {
	const roomEnsured = useEnsureRoomContext(props.room);

	const canPlayAudio = ref<boolean>(roomEnsured.value.canPlaybackAudio);

	const observable = computed<ReturnType<typeof roomAudioPlaybackAllowedObservable>>(() => {
		return roomAudioPlaybackAllowedObservable(roomEnsured.value);
	});

	async function startAudio(): Promise<void> {
		try {
			await roomEnsured.value.startAudio();
		} catch (error) {
			log.error('Failed to start audio playback:', error);
		}
	}

	watchEffect((onCleanup) => {
		const subscription = observable.value.subscribe({
			next: (evt) => {
				canPlayAudio.value = evt.canPlayAudio;
			},
			error: (err: unknown) => {
				log.error('Audio playback observable error:', err);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const audioPlayback: UseAudioPlayback = {
		canPlayAudio,
		startAudio,
	};

	return audioPlayback;
}
