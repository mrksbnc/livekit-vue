import { log, recordingStatusObservable } from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

import { useConnectionState } from './useConnectionState.ts';

export interface UseIsRecording {
	readonly isRecording: Ref<boolean>;
}

export interface UseIsRecordingProps {
	readonly room?: Room;
}

export function useIsRecording(props: UseIsRecordingProps): UseIsRecording {
	const r = useEnsureRoomContext(props.room);

	const { connectionState } = useConnectionState({ room: r.value });

	const isRecording = ref<boolean>(r.value.isRecording);

	const observable = computed<ReturnType<typeof recordingStatusObservable>>(() => {
		log.debug('Connection state:', connectionState.value);

		return recordingStatusObservable(r.value);
	});

	watchEffect((onCleanup): void => {
		const subscription = observable.value.subscribe({
			next: (recording: boolean): void => {
				isRecording.value = recording;
			},
			error: (err: unknown): void => {
				log.error('Recording status observer error:', err);
			},
		});

		onCleanup((): void => {
			subscription.unsubscribe();
		});
	});

	const recording: UseIsRecording = {
		isRecording,
	};

	return recording;
}
