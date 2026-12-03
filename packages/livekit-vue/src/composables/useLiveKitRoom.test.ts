import {
	DisconnectReason,
	MediaDeviceFailure,
	ParticipantEvent,
	Room,
	RoomEvent,
	Track,
	type RoomConnectOptions,
	type RoomOptions,
	type TrackPublication,
} from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, reactive, shallowReactive, shallowRef } from 'vue';

import { getAudioOutputState } from '@/composables/useAudioOutput';
import { ROOM_CONNECTION_STATE, useLiveKitRoom } from '@/composables/useLiveKitRoom';
import * as roomContext from '@/context/room.context';

vi.mock('livekit-client', async () => {
	const actual = await vi.importActual('livekit-client');
	return {
		...actual,
		Room: vi.fn(),
	};
});

vi.mock('@/context/room.context', () => ({
	useMaybeRoomContext: vi.fn(),
}));

function publication(source: Track.Source, isMuted: boolean): TrackPublication {
	return { source, isMuted } as unknown as TrackPublication;
}

describe('useLiveKitRoom', () => {
	const mockRoom = {
		connect: vi.fn().mockResolvedValue(undefined),
		disconnect: vi.fn(() => Promise.resolve(undefined)),
		simulateParticipants: vi.fn(),
		on: vi.fn().mockReturnThis(),
		off: vi.fn().mockReturnThis(),
		localParticipant: {
			setMicrophoneEnabled: vi.fn().mockResolvedValue(undefined),
			setCameraEnabled: vi.fn().mockResolvedValue(undefined),
			setScreenShareEnabled: vi.fn().mockResolvedValue(undefined),
			on: vi.fn().mockReturnThis(),
			off: vi.fn().mockReturnThis(),
		},
		switchActiveDevice: vi.fn().mockResolvedValue(true),
		state: ROOM_CONNECTION_STATE.DISCONNECTED,
	};

	let signalConnectedHandler: () => void;
	let connectedHandler: () => void;
	let disconnectedHandler: (reason?: DisconnectReason) => void;
	let mediaDevicesErrorHandler: (e: Error) => void;
	let encryptionErrorHandler: (e: Error) => void;

	beforeEach(() => {
		vi.clearAllMocks();
		localStorage.clear();
		mockRoom.state = ROOM_CONNECTION_STATE.DISCONNECTED;
		(Room as unknown as ReturnType<typeof vi.fn>).mockImplementation(function () {
			return mockRoom;
		});
		mockRoom.disconnect.mockImplementation(() => Promise.resolve(undefined));

		mockRoom.on.mockImplementation((event: RoomEvent, handler: (...args: unknown[]) => void) => {
			if (event === RoomEvent.SignalConnected) {
				signalConnectedHandler = handler;
			} else if (event === RoomEvent.Connected) {
				connectedHandler = handler;
			} else if (event === RoomEvent.Disconnected) {
				disconnectedHandler = handler;
			} else if (event === RoomEvent.MediaDevicesError) {
				mediaDevicesErrorHandler = handler;
			} else if (event === RoomEvent.EncryptionError) {
				encryptionErrorHandler = handler;
			}
			return mockRoom;
		});

		vi.mocked(roomContext.useMaybeRoomContext).mockReturnValue(
			shallowRef<Room | undefined>(undefined) as never,
		);
	});

	function localHandler(event: ParticipantEvent): (publication: TrackPublication) => void {
		const call = mockRoom.localParticipant.on.mock.calls.find(([name]) => name === event);

		return call?.[1] as (publication: TrackPublication) => void;
	}

	async function join(
		props: { persistUserChoices?: boolean; video?: boolean } = {},
	): Promise<void> {
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			audio: true,
			video: props.video ?? true,
			persistUserChoices: props.persistUserChoices,
		});
		await nextTick();
		signalConnectedHandler();
	}

	it('should create a new Room instance if none is passed', () => {
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
		});

		expect(Room).toHaveBeenCalledTimes(1);
	});

	it('applies the audio output to the room', async () => {
		const props = reactive<{ audioOutput: { deviceId: string } | boolean }>({
			audioOutput: false,
		});
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			get audioOutput() {
				return props.audioOutput;
			},
		});
		const output = getAudioOutputState(mockRoom as unknown as Room);

		expect(output.value).toBe(false);
		expect(mockRoom.switchActiveDevice).not.toHaveBeenCalled();

		props.audioOutput = { deviceId: 'headset' };
		await nextTick();

		expect(output.value).toBe(true);
		expect(mockRoom.switchActiveDevice).toHaveBeenCalledWith('audiooutput', 'headset');
	});

	it('keeps the audio output that the user selected when the prop gets an equal object', async () => {
		const props = shallowReactive({ audioOutput: { deviceId: 'headset' } });
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			get audioOutput() {
				return props.audioOutput;
			},
		});
		const output = getAudioOutputState(mockRoom as unknown as Room);
		output.value = false;

		props.audioOutput = { deviceId: 'headset' };
		await nextTick();

		expect(output.value).toBe(false);
		expect(mockRoom.switchActiveDevice).toHaveBeenCalledTimes(1);
	});

	it('should use passed room if provided', () => {
		const passedRoom = mockRoom as unknown as Room;

		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			room: passedRoom,
		});

		expect(Room).not.toHaveBeenCalled();
	});

	it('should use room from context if available and no room is passed', async () => {
		const contextRoom = mockRoom as unknown as Room;
		vi.mocked(roomContext.useMaybeRoomContext).mockReturnValue(shallowRef(contextRoom) as never);

		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
		});

		await nextTick();

		expect(mockRoom.connect).toHaveBeenCalled();
	});

	it('should connect when connect prop is true', async () => {
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
		});

		await nextTick();

		expect(mockRoom.connect).toHaveBeenCalledWith('wss://mock-server', 'mock-token', undefined);
	});

	it('should not connect when connect prop is false', async () => {
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: false,
		});

		await nextTick();

		expect(mockRoom.connect).not.toHaveBeenCalled();
		expect(mockRoom.disconnect).toHaveBeenCalled();
	});

	it('should set the connection state to Connected when connected', async () => {
		const { connectionState } = useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
		});

		await nextTick();

		connectedHandler();

		expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTED);
	});

	it('should set the connection state to Disconnected when disconnected', async () => {
		const { connectionState } = useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
		});

		await nextTick();
		connectedHandler();

		disconnectedHandler();

		expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.DISCONNECTED);
	});

	it('should set audio, video, and screen when SignalConnected', async () => {
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
			audio: true,
			video: true,
			screen: true,
		});

		await nextTick();

		signalConnectedHandler();

		expect(mockRoom.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(true, undefined);
		expect(mockRoom.localParticipant.setCameraEnabled).toHaveBeenCalledWith(true, undefined);
		expect(mockRoom.localParticipant.setScreenShareEnabled).toHaveBeenCalledWith(true, undefined);
	});

	it('should handle media device errors', async () => {
		const onMediaDeviceFailureMock = vi.fn();

		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
			onMediaDeviceFailure: onMediaDeviceFailureMock,
		});

		await nextTick();

		const error = new Error('Media device error');
		mediaDevicesErrorHandler(error);

		expect(onMediaDeviceFailureMock).toHaveBeenCalledWith(MediaDeviceFailure.getFailure(error));
	});

	it('should handle encryption errors', async () => {
		const onEncryptionErrorMock = vi.fn();

		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
			onEncryptionError: onEncryptionErrorMock,
		});

		await nextTick();

		const error = new Error('Encryption error');
		encryptionErrorHandler(error);

		expect(onEncryptionErrorMock).toHaveBeenCalledWith(error);
	});

	it('should set connection state to Failed if no server URL is provided', async () => {
		const onErrorMock = vi.fn();
		const { connectionState } = useLiveKitRoom({
			token: 'mock-token',
			serverUrl: '',
			connect: true,
			onError: onErrorMock,
		});

		await nextTick();

		expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);
		expect(onErrorMock).toHaveBeenCalledWith(expect.any(Error));
	});

	it('should simulate participants when simulateParticipants is set', async () => {
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
			simulateParticipants: 5,
		});

		await nextTick();

		expect(mockRoom.simulateParticipants).toHaveBeenCalledWith({
			participants: {
				count: 5,
			},
			publish: {
				audio: true,
				useRealTracks: true,
			},
		});
	});

	it('should disconnect when connect changes to false', async () => {
		const props = reactive({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
		});

		useLiveKitRoom(props);
		await nextTick();

		expect(mockRoom.disconnect).not.toHaveBeenCalled();

		props.connect = false;
		await nextTick();

		expect(mockRoom.disconnect).toHaveBeenCalled();
	});

	it('should pass connectOptions to room.connect', async () => {
		const connectOptions = { autoSubscribe: false };
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
			connectOptions,
		});

		await nextTick();

		expect(mockRoom.connect).toHaveBeenCalledWith(
			'wss://mock-server',
			'mock-token',
			connectOptions,
		);
	});

	it('stays connected when the connectOptions prop gets an equal object', async () => {
		const props = shallowReactive<{ connectOptions: RoomConnectOptions }>({
			connectOptions: { autoSubscribe: false },
		});
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			get connectOptions() {
				return props.connectOptions;
			},
		});
		await nextTick();

		props.connectOptions = { autoSubscribe: false };
		await nextTick();
		expect(mockRoom.connect).toHaveBeenCalledTimes(1);
		expect(mockRoom.disconnect).not.toHaveBeenCalled();

		props.connectOptions = { autoSubscribe: true };
		await nextTick();
		expect(mockRoom.disconnect).toHaveBeenCalledTimes(1);
		expect(mockRoom.connect).toHaveBeenLastCalledWith('wss://mock-server', 'mock-token', {
			autoSubscribe: true,
		});
	});

	it('keeps the room when the options prop gets an equal object', async () => {
		const props = shallowReactive<{ options: RoomOptions }>({ options: { dynacast: true } });
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			get options() {
				return props.options;
			},
		});

		props.options = { dynacast: true };
		await nextTick();
		expect(Room).toHaveBeenCalledTimes(1);

		props.options = { dynacast: false };
		await nextTick();
		expect(Room).toHaveBeenCalledTimes(2);
	});

	it('should pass options to new Room constructor', () => {
		const roomOptions: Partial<RoomOptions> = { publishDefaults: { videoCodec: 'vp8' } };
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			options: roomOptions,
		});

		expect(Room).toHaveBeenCalledWith(roomOptions);
	});

	it('should call onConnected when connected event is emitted', async () => {
		const onConnectedMock = vi.fn();
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
			onConnected: onConnectedMock,
		});

		await nextTick();

		connectedHandler();

		expect(onConnectedMock).toHaveBeenCalledTimes(1);
	});

	it('should call onDisconnected when disconnected event is emitted', async () => {
		const onDisconnectedMock = vi.fn();
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			connect: true,
			onDisconnected: onDisconnectedMock,
		});

		await nextTick();
		connectedHandler();

		const reason = DisconnectReason.CLIENT_INITIATED;
		disconnectedHandler(reason);

		expect(onDisconnectedMock).toHaveBeenCalledWith(reason);
	});

	it('connects once a token arrives in reactive props', async () => {
		const props = reactive({
			token: undefined as string | undefined,
			serverUrl: 'wss://mock-server',
		});
		useLiveKitRoom(props);
		await nextTick();
		expect(mockRoom.connect).not.toHaveBeenCalled();

		props.token = 'late-token';
		await nextTick();
		expect(mockRoom.connect).toHaveBeenCalledWith('wss://mock-server', 'late-token', undefined);
	});

	describe('remembered camera and microphone state', () => {
		const CHOICES_KEY = 'lk-user-choices';

		function remember(choices: Record<string, unknown>): void {
			localStorage.setItem(CHOICES_KEY, JSON.stringify(choices));
		}

		function stored(): Record<string, unknown> {
			return JSON.parse(localStorage.getItem(CHOICES_KEY) ?? '{}') as Record<string, unknown>;
		}

		it('keeps the camera and microphone off when they were off last time', async () => {
			remember({ videoEnabled: false, audioEnabled: false });

			await join();

			expect(mockRoom.localParticipant.setCameraEnabled).toHaveBeenCalledWith(false, undefined);
			expect(mockRoom.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(false, undefined);
		});

		it('uses the props when nothing is remembered', async () => {
			await join();

			expect(mockRoom.localParticipant.setCameraEnabled).toHaveBeenCalledWith(true, undefined);
			expect(mockRoom.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(true, undefined);
		});

		it('never turns on a device the props leave off', async () => {
			remember({ videoEnabled: true, audioEnabled: true });

			await join({ video: false });

			expect(mockRoom.localParticipant.setCameraEnabled).toHaveBeenCalledWith(false, undefined);
		});

		it('ignores the remembered state when persistUserChoices is false', async () => {
			remember({ videoEnabled: false });

			await join({ persistUserChoices: false });

			expect(mockRoom.localParticipant.setCameraEnabled).toHaveBeenCalledWith(true, undefined);
		});

		it('remembers when the camera is turned off and on again', async () => {
			await join();

			localHandler(ParticipantEvent.TrackMuted)(publication(Track.Source.Camera, true));
			expect(stored()).toMatchObject({ videoEnabled: false });

			localHandler(ParticipantEvent.TrackUnmuted)(publication(Track.Source.Camera, false));
			expect(stored()).toMatchObject({ videoEnabled: true });
		});

		it('remembers the microphone without touching the camera', async () => {
			remember({ videoEnabled: false, audioEnabled: true, username: 'Ada' });

			await join();
			localHandler(ParticipantEvent.LocalTrackPublished)(
				publication(Track.Source.Microphone, true),
			);

			expect(stored()).toMatchObject({ videoEnabled: false, audioEnabled: false, username: 'Ada' });
		});

		it('does not remember screen shares or anything when persistUserChoices is false', async () => {
			await join();
			localHandler(ParticipantEvent.TrackMuted)(publication(Track.Source.ScreenShare, true));
			expect(localStorage.getItem(CHOICES_KEY)).toBeNull();

			vi.clearAllMocks();
			await join({ persistUserChoices: false });
			localHandler(ParticipantEvent.TrackMuted)(publication(Track.Source.Camera, true));
			expect(localStorage.getItem(CHOICES_KEY)).toBeNull();
		});
	});
});
