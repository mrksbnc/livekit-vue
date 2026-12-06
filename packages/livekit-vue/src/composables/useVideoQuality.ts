import { log } from '@livekit/components-core';
import {
	RoomEvent,
	Track,
	VideoPresets,
	VideoQuality,
	type LocalVideoTrack,
	type RemoteTrack,
	type RemoteTrackPublication,
	type Room,
	type VideoResolution,
} from 'livekit-client';
import { ref, type Ref } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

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

/** The video quality to start a room with. A missing value is `auto`. */
export interface VideoQualityChoices {
	readonly receive?: ReceiveQuality;
	readonly send?: SendResolution;
}

export interface UseVideoQualityProps {
	readonly room?: Room;
}

export interface UseVideoQuality {
	readonly receiveQuality: Ref<ReceiveQuality>;
	readonly sendResolution: Ref<SendResolution>;
	readonly setReceiveQuality: (quality: ReceiveQuality) => void;
	readonly setSendResolution: (resolution: SendResolution) => Promise<void>;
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

const states = new WeakMap<Room, UseVideoQuality>();

function apply(publication: RemoteTrackPublication, quality: ReceiveQuality): void {
	if (publication.source === Track.Source.Camera && publication.isSubscribed) {
		publication.setVideoQuality(RECEIVE_LAYERS[quality]);
	}
}

/** The video quality of a room, the same one for every caller. */
export function getVideoQuality(room: Room): UseVideoQuality {
	const existing = states.get(room);

	if (existing !== undefined) {
		return existing;
	}

	// The capture resolution of the room before a fixed one replaces it.
	const autoResolution = room.options.videoCaptureDefaults?.resolution;
	const receiveQuality = ref<ReceiveQuality>(RECEIVE_QUALITY.AUTO);
	const sendResolution = ref<SendResolution>(SEND_RESOLUTION.AUTO);

	/** A resolution was chosen while the camera was off, and the camera does not have it yet. */
	let isResolutionPending = false;

	function setReceiveQuality(quality: ReceiveQuality): void {
		receiveQuality.value = quality;

		for (const participant of room.remoteParticipants.values()) {
			for (const publication of participant.videoTrackPublications.values()) {
				apply(publication, quality);
			}
		}
	}

	function camera(): LocalVideoTrack | undefined {
		return room.localParticipant.getTrackPublication(Track.Source.Camera)?.videoTrack;
	}

	async function restartCamera(track: LocalVideoTrack): Promise<void> {
		const deviceId = await track.getDeviceId();
		await track.restartTrack({ ...room.options.videoCaptureDefaults, deviceId });
	}

	async function setSendResolution(resolution: SendResolution): Promise<void> {
		const size = resolution === SEND_RESOLUTION.AUTO ? autoResolution : SEND_SIZES[resolution];
		room.options.videoCaptureDefaults = { ...room.options.videoCaptureDefaults, resolution: size };
		sendResolution.value = resolution;

		const track = camera();

		// A camera that is off is not turned on for this. The client turns it on again with the
		// resolution that it had, so it gets the new one right after that. A camera that the room
		// makes later starts with the resolution of the room.
		isResolutionPending = track?.isMuted === true;

		if (track === undefined || track.isMuted) {
			return;
		}

		await restartCamera(track);
	}

	// The room keeps the listeners, so that the quality holds also while no component shows it.
	room.on(RoomEvent.TrackUnmuted, (publication, participant) => {
		const track = camera();

		if (
			!isResolutionPending ||
			!participant.isLocal ||
			publication.source !== Track.Source.Camera ||
			track === undefined
		) {
			return;
		}

		isResolutionPending = false;
		restartCamera(track).catch((error: unknown) => {
			log.warn('Failed to apply the send resolution:', error);
		});
	});

	room.on(RoomEvent.TrackSubscribed, (_track: RemoteTrack, publication: RemoteTrackPublication) => {
		apply(publication, receiveQuality.value);
	});

	const videoQuality: UseVideoQuality = {
		receiveQuality,
		sendResolution,
		setReceiveQuality,
		setSendResolution,
	};
	states.set(room, videoQuality);

	return videoQuality;
}

export function useVideoQuality(props: UseVideoQualityProps = {}): UseVideoQuality {
	return getVideoQuality(useEnsureRoomContext(props.room).value);
}
