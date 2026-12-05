import { log, setupStartVideo } from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseStartVideoProps {
	readonly room?: Room;
}

export interface UseStartVideo {
	readonly canPlayVideo: Ref<boolean>;
	readonly onClick: () => Promise<void>;
}

export function useStartVideo(props: UseStartVideoProps = {}): UseStartVideo {
	const roomEnsured = useEnsureRoomContext(props.room);

	const canPlayVideo = ref<boolean>(roomEnsured.value.canPlaybackVideo);

	const setupStartVideoResult = computed<ReturnType<typeof setupStartVideo>>(() => {
		return setupStartVideo();
	});

	watchEffect((onCleanup) => {
		const subscription = setupStartVideoResult.value
			.roomVideoPlaybackAllowedObservable(roomEnsured.value)
			.subscribe({
				next: (evt) => {
					canPlayVideo.value = evt.canPlayVideo;
				},
				error: (error: unknown) => {
					log.error('Error in room video playback allowed observer:', error);
				},
			});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	async function onClick(): Promise<void> {
		await setupStartVideoResult.value.handleStartVideoPlayback(roomEnsured.value);
	}

	const result: UseStartVideo = {
		canPlayVideo,
		onClick,
	};

	return result;
}
