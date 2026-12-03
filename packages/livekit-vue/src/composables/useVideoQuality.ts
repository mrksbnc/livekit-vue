import {
	RoomEvent,
	Track,
	VideoPresets,
	VideoQuality,
	type RemoteTrack,
	type RemoteTrackPublication,
	type Room,
	type VideoResolution,
} from 'livekit-client';
import { onScopeDispose, ref, type Ref } from 'vue';

import { useEnsureRoomContext } from '@/context/room.context';

export const RECEIVE_QUALITY = {
	/** No limit: the client and the server choose the quality. */
	AUTO: 'auto',
	/** The same as `AUTO`, because a client limits the quality and does not force one. */
	HIGH: 'high',
	MEDIUM: 'medium',
	LOW: 'low',
} as const;

export type ReceiveQuality = (typeof RECEIVE_QUALITY)[keyof typeof RECEIVE_QUALITY];

export const SEND_RESOLUTION = {
	/** The resolution that the room was created with. */
	AUTO: 'auto',
	FULL_HD: '1080p',
	HD: '720p',
	SD: '360p',
} as const;

export type SendResolution = (typeof SEND_RESOLUTION)[keyof typeof SEND_RESOLUTION];

export const VIDEO_QUALITY_KIND = {
	RECEIVE: 'receive',
	SEND: 'send',
} as const;

export type VideoQualityKind = (typeof VIDEO_QUALITY_KIND)[keyof typeof VIDEO_QUALITY_KIND];

export interface UseVideoQualityProps {
	readonly room?: Room;
}

export interface UseVideoQuality {
	readonly receiveQuality: Ref<ReceiveQuality>;
	readonly sendResolution: Ref<SendResolution>;
	readonly setReceiveQuality: (quality: ReceiveQuality) => void;
	readonly setSendResolution: (resolution: SendResolution) => Promise<void>;
}

interface VideoQualityState {
	readonly receive: Ref<ReceiveQuality>;
	readonly send: Ref<SendResolution>;
	/** The capture resolution of the room before a fixed one replaces it. */
	readonly autoResolution: VideoResolution | undefined;
}

const RECEIVE_LAYERS: Record<ReceiveQuality, VideoQuality> = {
	[RECEIVE_QUALITY.AUTO]: VideoQuality.HIGH,
	[RECEIVE_QUALITY.HIGH]: VideoQuality.HIGH,
	[RECEIVE_QUALITY.MEDIUM]: VideoQuality.MEDIUM,
	[RECEIVE_QUALITY.LOW]: VideoQuality.LOW,
};

const SEND_SIZES: Record<Exclude<SendResolution, 'auto'>, VideoResolution> = {
	[SEND_RESOLUTION.FULL_HD]: VideoPresets.h1080.resolution,
	[SEND_RESOLUTION.HD]: VideoPresets.h720.resolution,
	[SEND_RESOLUTION.SD]: VideoPresets.h360.resolution,
};

const states = new WeakMap<Room, VideoQualityState>();

function stateOf(room: Room): VideoQualityState {
	const existing = states.get(room);

	if (existing !== undefined) {
		return existing;
	}

	const state: VideoQualityState = {
		receive: ref<ReceiveQuality>(RECEIVE_QUALITY.AUTO),
		send: ref<SendResolution>(SEND_RESOLUTION.AUTO),
		autoResolution: room.options.videoCaptureDefaults?.resolution,
	};
	states.set(room, state);

	return state;
}

export function useVideoQuality(props: UseVideoQualityProps = {}): UseVideoQuality {
	const room = useEnsureRoomContext(props.room).value;
	const state = stateOf(room);

	function apply(publication: RemoteTrackPublication): void {
		if (publication.source === Track.Source.Camera && publication.isSubscribed) {
			publication.setVideoQuality(RECEIVE_LAYERS[state.receive.value]);
		}
	}

	function onTrackSubscribed(_track: RemoteTrack, publication: RemoteTrackPublication): void {
		apply(publication);
	}

	function setReceiveQuality(quality: ReceiveQuality): void {
		state.receive.value = quality;

		for (const participant of room.remoteParticipants.values()) {
			for (const publication of participant.videoTrackPublications.values()) {
				apply(publication);
			}
		}
	}

	async function setSendResolution(resolution: SendResolution): Promise<void> {
		const size =
			resolution === SEND_RESOLUTION.AUTO ? state.autoResolution : SEND_SIZES[resolution];
		room.options.videoCaptureDefaults = { ...room.options.videoCaptureDefaults, resolution: size };
		state.send.value = resolution;

		const track = room.localParticipant.getTrackPublication(Track.Source.Camera)?.videoTrack;

		if (track === undefined || track.isMuted) {
			return;
		}

		const deviceId = await track.getDeviceId();
		await track.restartTrack({ ...room.options.videoCaptureDefaults, deviceId, resolution: size });
	}

	room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);

	onScopeDispose(() => {
		room.off(RoomEvent.TrackSubscribed, onTrackSubscribed);
	});

	const videoQuality: UseVideoQuality = {
		receiveQuality: state.receive,
		sendResolution: state.send,
		setReceiveQuality,
		setSendResolution,
	};

	return videoQuality;
}
