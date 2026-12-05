import type {
	AudioCaptureOptions,
	AudioOutputOptions,
	DisconnectReason,
	MediaDeviceFailure,
	Room,
	RoomConnectOptions,
	RoomOptions,
	ScreenShareCaptureOptions,
	VideoCaptureOptions,
} from 'livekit-client';

import type { VideoQualityChoices } from '#/composables/useVideoQuality.ts';

import type { RoomEncryptionOptions } from './encryption.types.ts';

export interface LiveKitRoomProps {
	serverUrl: string | undefined;
	token: string | undefined;
	audio?: AudioCaptureOptions | boolean;
	video?: VideoCaptureOptions | boolean;
	screen?: ScreenShareCaptureOptions | boolean;
	/** `false` mutes the audio of the room, and `{ deviceId }` picks the speaker that plays it. */
	audioOutput?: AudioOutputOptions | boolean;
	/** The video quality to start with, such as the choices of `PreJoin`. A change applies at once. */
	videoQuality?: VideoQualityChoices;
	persistUserChoices?: boolean;
	connect?: boolean;
	options?: RoomOptions;
	connectOptions?: RoomConnectOptions;
	/** Encrypts the media and the data of the room from end to end. */
	encryption?: RoomEncryptionOptions;
	room?: Room;
	simulateParticipants?: number | undefined;
	onConnected?: () => void;
	onDisconnected?: (reason?: DisconnectReason) => void;
	onError?: (error: Error) => void;
	onMediaDeviceFailure?: (failure?: MediaDeviceFailure) => void;
	onEncryptionError?: (error: Error) => void;
}
