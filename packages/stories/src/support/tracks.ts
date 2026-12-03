import type { TrackReference, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { RemoteAudioTrack, RemoteTrackPublication, RoomEvent, Track } from 'livekit-client';
import {
	computed,
	onScopeDispose,
	shallowRef,
	watch,
	type ComputedRef,
	type ShallowRef,
} from 'vue';

import { useRemoteParticipants, useRoomContext, useTracks } from '@mrksbnc/livekit-vue';

export function useCameraTracks(): ComputedRef<TrackReferenceOrPlaceholder[]> {
	const { trackReferences } = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], {
		onlySubscribed: false,
	});

	return trackReferences;
}

export function useFirstCameraTrack(): ComputedRef<TrackReferenceOrPlaceholder | undefined> {
	const tracks = useCameraTracks();

	return computed<TrackReferenceOrPlaceholder | undefined>(() => {
		return tracks.value[0];
	});
}

/**
 * Publishes a microphone for the first remote participant, because the simulation can't create a
 * remote track. The track comes from a peer connection that never connects, so it has no sound.
 */
export function useRemoteMicrophone(): ShallowRef<TrackReference | undefined> {
	const room = useRoomContext();
	const { participants } = useRemoteParticipants();
	const { trackReferences } = useTracks([Track.Source.Microphone], { onlySubscribed: false });
	const connection = new RTCPeerConnection();
	const microphone = shallowRef<TrackReference | undefined>(undefined);

	watch(
		[participants, trackReferences],
		([[participant], [local]]) => {
			const info = local?.publication.trackInfo;

			if (microphone.value !== undefined || participant === undefined || info === undefined) {
				return;
			}

			const { receiver } = connection.addTransceiver('audio');
			const publication = new RemoteTrackPublication(Track.Kind.Audio, info, true);
			const track = new RemoteAudioTrack(receiver.track, publication.trackSid, receiver);

			publication.setTrack(track);
			participant.trackPublications.set(publication.trackSid, publication);
			participant.audioTrackPublications.set(publication.trackSid, publication);
			microphone.value = { participant, publication, source: Track.Source.Microphone };
			room.value.emit(RoomEvent.TrackSubscribed, track, publication, participant);
		},
		{ immediate: true },
	);

	onScopeDispose(() => {
		connection.close();
	});

	return microphone;
}
