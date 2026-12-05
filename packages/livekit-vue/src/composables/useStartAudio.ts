import { log, setupStartAudio } from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseStartAudioProps {
	readonly room?: Room;
}

export interface UseStartAudio {
	readonly canPlayAudio: Ref<boolean>;
	readonly onClick: () => Promise<void>;
}

export function useStartAudio(props: UseStartAudioProps = {}): UseStartAudio {
	const roomEnsured = useEnsureRoomContext(props.room);

	const canPlayAudio = ref<boolean>(roomEnsured.value.canPlaybackAudio);

	const setupStartAudioResult = computed<ReturnType<typeof setupStartAudio>>(() => {
		return setupStartAudio();
	});

	watchEffect((onCleanup) => {
		const subscription = setupStartAudioResult.value
			.roomAudioPlaybackAllowedObservable(roomEnsured.value)
			.subscribe({
				next: (evt) => {
					canPlayAudio.value = evt.canPlayAudio;
				},
				error: (error: unknown) => {
					log.error('Error in room audio playback allowed observer:', error);
				},
			});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	async function onClick(): Promise<void> {
		await setupStartAudioResult.value.handleStartAudioPlayback(roomEnsured.value);
	}

	const result: UseStartAudio = {
		canPlayAudio,
		onClick,
	};

	return result;
}
