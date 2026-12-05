import { log, observeParticipantMedia, type ParticipantMedia } from '@livekit/components-core';
import type { LocalParticipant, Room, TrackPublication } from 'livekit-client';
import { ref, shallowRef, watchEffect, type Ref, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseLocalParticipantProps {
	readonly room?: Room;
}

export interface UseLocalParticipant {
	readonly isMicrophoneEnabled: Ref<boolean>;
	readonly isScreenShareEnabled: Ref<boolean>;
	readonly isCameraEnabled: Ref<boolean>;
	readonly microphoneTrack: ShallowRef<TrackPublication | undefined>;
	readonly cameraTrack: ShallowRef<TrackPublication | undefined>;
	readonly lastMicrophoneError: Ref<Error | undefined>;
	readonly lastCameraError: Ref<Error | undefined>;
	readonly localParticipant: ShallowRef<LocalParticipant | undefined>;
}

export function useLocalParticipant(props: UseLocalParticipantProps = {}): UseLocalParticipant {
	const room = useEnsureRoomContext(props.room);
	const initialParticipant = room.value.localParticipant;

	const localParticipant = shallowRef<LocalParticipant | undefined>(initialParticipant);
	const isMicrophoneEnabled = ref<boolean>(initialParticipant.isMicrophoneEnabled);
	const isCameraEnabled = ref<boolean>(initialParticipant.isCameraEnabled);
	const isScreenShareEnabled = ref<boolean>(initialParticipant.isScreenShareEnabled);
	const lastMicrophoneError = ref<Error | undefined>(initialParticipant.lastMicrophoneError);
	const lastCameraError = ref<Error | undefined>(initialParticipant.lastCameraError);
	const microphoneTrack = shallowRef<TrackPublication | undefined>(undefined);
	const cameraTrack = shallowRef<TrackPublication | undefined>(undefined);

	function handleUpdate(media: ParticipantMedia<LocalParticipant>): void {
		isCameraEnabled.value = media.isCameraEnabled;
		isMicrophoneEnabled.value = media.isMicrophoneEnabled;
		isScreenShareEnabled.value = media.isScreenShareEnabled;
		cameraTrack.value = media.cameraTrack;
		microphoneTrack.value = media.microphoneTrack;
		lastMicrophoneError.value = media.participant.lastMicrophoneError;
		lastCameraError.value = media.participant.lastCameraError;
		localParticipant.value = media.participant;
	}

	watchEffect((onCleanup) => {
		const mediaObservable = observeParticipantMedia(room.value.localParticipant);

		const subscription = mediaObservable.subscribe({
			next: handleUpdate,
			error: (err: unknown) => {
				log.error('Error in participant media observable:', err);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseLocalParticipant = {
		isMicrophoneEnabled,
		isScreenShareEnabled,
		isCameraEnabled,
		microphoneTrack,
		cameraTrack,
		lastMicrophoneError,
		lastCameraError,
		localParticipant,
	};

	return result;
}
