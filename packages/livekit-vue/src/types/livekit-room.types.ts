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

export interface LiveKitRoomProps {
	serverUrl: string | undefined;
	token: string | undefined;
	audio?: AudioCaptureOptions | boolean;
	video?: VideoCaptureOptions | boolean;
	screen?: ScreenShareCaptureOptions | boolean;
	/** `false` mutes the audio of the room, and `{ deviceId }` picks the speaker that plays it. */
	audioOutput?: AudioOutputOptions | boolean;
	persistUserChoices?: boolean;
	connect?: boolean;
	options?: RoomOptions;
	connectOptions?: RoomConnectOptions;
	room?: Room;
	simulateParticipants?: number | undefined;
	onConnected?: () => void;
	onDisconnected?: (reason?: DisconnectReason) => void;
	onError?: (error: Error) => void;
	onMediaDeviceFailure?: (failure?: MediaDeviceFailure) => void;
	onEncryptionError?: (error: Error) => void;
}
