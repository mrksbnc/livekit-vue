import { log } from '@livekit/components-core';
import { flushPromises, mount } from '@vue/test-utils';
import {
	BaseKeyProvider,
	ConnectionError,
	DisconnectReason,
	ExternalE2EEKeyProvider,
	MediaDeviceFailure,
	ParticipantEvent,
	Room,
	RoomEvent,
	Track,
	VideoPresets,
	type RoomConnectOptions,
	type RoomOptions,
	type TrackPublication,
} from 'livekit-client';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { defineComponent, nextTick, reactive, shallowReactive, shallowRef } from 'vue';

import { getAudioOutputState } from '#/composables/useAudioOutput.ts';
import { ROOM_CONNECTION_STATE, useLiveKitRoom } from '#/composables/useLiveKitRoom.ts';
import { getVideoQuality, type VideoQualityChoices } from '#/composables/useVideoQuality.ts';
import * as roomContext from '#/context/room.context.ts';
import type { LiveKitRoomProps, RoomEncryptionOptions } from '#/types/index.ts';

vi.mock('livekit-client', async () => {
	const actual = await vi.importActual('livekit-client');
	return {
		...actual,
		Room: vi.fn(),
	};
});

vi.mock('#/context/room.context.ts', () => ({
	useMaybeRoomContext: vi.fn(),
}));

function publication(source: Track.Source, isMuted: boolean): TrackPublication {
	return { source, isMuted } as unknown as TrackPublication;
}

type ReactiveProps = { -readonly [K in keyof LiveKitRoomProps]: LiveKitRoomProps[K] };

/** A token in the form of an access token, without a real signature. */
function accessToken(identity: string, room: string, exp: number): string {
	return `header.${btoa(JSON.stringify({ sub: identity, video: { room }, exp }))}.signature`;
}

function encryptedProps(more: Partial<LiveKitRoomProps>): ReactiveProps {
	return shallowReactive<ReactiveProps>({
		token: 'mock-token',
		serverUrl: 'wss://mock-server',
		...more,
	});
}

/** The props of a connection, and a new token for the same room and participant. */
function sameSession(): { props: ReactiveProps; next: string } {
	const props = shallowReactive<ReactiveProps>({
		token: accessToken('ada', 'standup', 1),
		serverUrl: 'wss://mock-server',
		onError: vi.fn(),
	});

	return { props, next: accessToken('ada', 'standup', 2) };
}

describe('useLiveKitRoom', () => {
	const mockRoom = {
		connect: vi.fn().mockResolvedValue(undefined),
		disconnect: vi.fn(() => Promise.resolve(undefined)),
		dispose: vi.fn(() => Promise.resolve(undefined)),
		setE2EEEnabled: vi.fn(() => Promise.resolve(undefined)),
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

	it('applies the video quality to the room before it connects', async () => {
		const props = shallowReactive<{ videoQuality: VideoQualityChoices }>({
			videoQuality: { receive: 'low', send: '360p' },
		});
		const room = Object.assign(mockRoom, {
			options: { videoCaptureDefaults: { deviceId: 'cam' } },
			remoteParticipants: new Map(),
		});
		const resolutionAtConnect = vi.fn();
		mockRoom.connect.mockImplementation(() => {
			resolutionAtConnect(room.options.videoCaptureDefaults);

			return Promise.resolve();
		});
		Object.assign(mockRoom.localParticipant, { getTrackPublication: vi.fn() });
		useLiveKitRoom({
			token: 'mock-token',
			serverUrl: 'wss://mock-server',
			get videoQuality() {
				return props.videoQuality;
			},
		});
		const quality = getVideoQuality(room as unknown as Room);

		expect(resolutionAtConnect).toHaveBeenCalledWith({
			deviceId: 'cam',
			resolution: VideoPresets.h360.resolution,
		});
		expect(quality.receiveQuality.value).toBe('low');

		// An equal choice keeps what the user selected in the call.
		quality.setReceiveQuality('medium');
		props.videoQuality = { receive: 'low', send: '720p' };
		await nextTick();

		expect(quality.receiveQuality.value).toBe('medium');
		expect(quality.sendResolution.value).toBe('720p');
	});

	it('reports a send resolution that the camera does not accept', async () => {
		const onError = vi.fn();
		Object.assign(mockRoom, { options: {}, remoteParticipants: new Map() });
		Object.assign(mockRoom.localParticipant, {
			getTrackPublication: vi.fn().mockReturnValue({
				videoTrack: {
					isMuted: false,
					getDeviceId: vi.fn().mockResolvedValue('cam'),
					restartTrack: vi.fn().mockRejectedValue(new Error('busy')),
				},
			}),
		});
		useLiveKitRoom({
			token: undefined,
			serverUrl: undefined,
			videoQuality: { send: '1080p' },
			onError,
		});
		await flushPromises();

		expect(onError).toHaveBeenCalledExactlyOnceWith(new Error('busy'));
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

	it('keeps the connection when the token is refreshed for the same room and participant', async () => {
		const props = shallowReactive<ReactiveProps>({
			token: accessToken('ada', 'standup', 1),
			serverUrl: 'wss://mock-server',
		});
		useLiveKitRoom(props);
		await nextTick();

		props.token = accessToken('ada', 'standup', 2);
		await nextTick();

		expect(mockRoom.connect).toHaveBeenCalledTimes(1);
		expect(mockRoom.disconnect).not.toHaveBeenCalled();
	});

	it('connects again with a token for another room', async () => {
		const props = shallowReactive<ReactiveProps>({
			token: accessToken('ada', 'standup', 1),
			serverUrl: 'wss://mock-server',
		});
		useLiveKitRoom(props);
		await nextTick();

		const next = accessToken('ada', 'retro', 1);
		props.token = next;
		await nextTick();

		expect(mockRoom.disconnect).toHaveBeenCalledTimes(1);
		expect(mockRoom.connect).toHaveBeenLastCalledWith('wss://mock-server', next, undefined);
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

	describe('a new token for the same room and participant', () => {
		beforeEach(() => {
			vi.spyOn(log, 'warn').mockImplementation(() => undefined);
		});

		it('connects again after the connection failed', async () => {
			const { props, next } = sameSession();
			mockRoom.connect.mockRejectedValueOnce(new Error('invalid token'));
			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);

			props.token = next;
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(2);
			expect(mockRoom.connect).toHaveBeenLastCalledWith('wss://mock-server', next, undefined);
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTED);
		});

		it('connects again with each new token while the connection fails', async () => {
			const { props, next } = sameSession();
			mockRoom.connect
				.mockRejectedValueOnce(new Error('invalid token'))
				.mockRejectedValueOnce(new Error('invalid token'))
				.mockRejectedValueOnce(new Error('invalid token'));
			useLiveKitRoom(props);
			await flushPromises();

			props.token = next;
			await flushPromises();
			props.token = accessToken('ada', 'standup', 3);
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(3);
			expect(props.onError).toHaveBeenCalledTimes(3);
		});

		it('connects again after the server ended the connection', async () => {
			const { props, next } = sameSession();
			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			disconnectedHandler(DisconnectReason.SERVER_SHUTDOWN);

			props.token = next;
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(2);
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTED);
		});

		it('connects again after the connection was lost for no known reason', async () => {
			const { props, next } = sameSession();
			useLiveKitRoom(props);
			await flushPromises();
			disconnectedHandler();

			props.token = next;
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(2);
		});

		it('stays out of a room that the app disconnected', async () => {
			const { props, next } = sameSession();
			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			disconnectedHandler(DisconnectReason.CLIENT_INITIATED);

			props.token = next;
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(1);
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.DISCONNECTED);
		});

		it('stays out when the app disconnected the room while it connected', async () => {
			const { props, next } = sameSession();
			mockRoom.connect.mockRejectedValueOnce(
				ConnectionError.cancelled('Client initiated disconnect'),
			);
			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);

			props.token = next;
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(1);
		});

		it('keeps a connection that came back by itself', async () => {
			const { props, next } = sameSession();
			useLiveKitRoom(props);
			await flushPromises();
			disconnectedHandler(DisconnectReason.SERVER_SHUTDOWN);
			connectedHandler();

			props.token = next;
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(1);
		});

		it('does not connect a room that should not connect', async () => {
			const { props, next } = sameSession();
			mockRoom.connect.mockRejectedValueOnce(new Error('invalid token'));
			useLiveKitRoom(props);
			await flushPromises();
			props.connect = false;
			await flushPromises();

			props.token = next;
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(1);
		});

		it('connects once when the token is for another room after a failure', async () => {
			const { props } = sameSession();
			mockRoom.connect.mockRejectedValueOnce(new Error('invalid token'));
			useLiveKitRoom(props);
			await flushPromises();

			props.token = accessToken('ada', 'retro', 1);
			await flushPromises();

			expect(mockRoom.connect).toHaveBeenCalledTimes(2);
		});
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

	describe('connections that fail, and props that change on the way', () => {
		const CONNECTION = { token: 'mock-token', serverUrl: 'wss://mock-server' };

		it('fails with the error of the connection, and passes it to onError', async () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);
			const failure = new Error('could not establish signal connection');
			const onError = vi.fn();
			mockRoom.connect.mockRejectedValueOnce(failure);

			const { connectionState } = useLiveKitRoom({ ...CONNECTION, onError });

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTING);

			await flushPromises();

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);
			expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
			expect(warn).toHaveBeenCalledWith('Connection error:', failure);
		});

		it('makes an error of a rejection that is none', async () => {
			vi.spyOn(log, 'warn').mockImplementation(() => undefined);
			const onError = vi.fn<(error: Error) => void>();
			mockRoom.connect.mockRejectedValueOnce('timeout');

			useLiveKitRoom({ ...CONNECTION, onError });
			await flushPromises();

			expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
			expect(onError.mock.calls[0]?.[0].message).toBe('timeout');
		});

		it('ignores a connection that fails after connect became false', async () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);
			const onError = vi.fn();
			let failConnect: ((error: Error) => void) | undefined;
			mockRoom.connect.mockImplementationOnce(() => {
				return new Promise<void>((_resolve, reject) => {
					failConnect = reject;
				});
			});
			const props = reactive({ ...CONNECTION, connect: true, onError });
			const { connectionState } = useLiveKitRoom(props);
			await nextTick();

			props.connect = false;
			await flushPromises();
			failConnect?.(new Error('the connection was cancelled'));
			await flushPromises();

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.DISCONNECTED);
			expect(onError).not.toHaveBeenCalled();
			expect(warn).not.toHaveBeenCalled();
		});

		it('is not connected by a connection that ends after connect became false', async () => {
			let finishConnect: (() => void) | undefined;
			mockRoom.connect.mockImplementationOnce(() => {
				return new Promise<void>((resolve) => {
					finishConnect = resolve;
				});
			});
			const props = reactive({ ...CONNECTION, connect: true });
			const { connectionState } = useLiveKitRoom(props);
			await nextTick();

			props.connect = false;
			await flushPromises();
			finishConnect?.();
			await flushPromises();

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.DISCONNECTED);
		});

		it('keeps its state when a disconnect ends after connect became true again', async () => {
			let finishDisconnect: (() => void) | undefined;
			mockRoom.disconnect.mockImplementation(() => {
				return new Promise<undefined>((resolve) => {
					finishDisconnect = () => {
						resolve(undefined);
					};
				});
			});
			const props = reactive({ ...CONNECTION, connect: false });
			const { connectionState } = useLiveKitRoom(props);
			await nextTick();

			props.connect = true;
			await flushPromises();
			expect(mockRoom.connect).toHaveBeenCalledOnce();
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTED);

			finishDisconnect?.();
			await flushPromises();

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTED);
		});

		it('is disconnected also when the room can not disconnect', async () => {
			const props = reactive({ ...CONNECTION, connect: true });
			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			mockRoom.disconnect.mockImplementation(() => Promise.reject(new Error('already closed')));

			props.connect = false;
			await flushPromises();

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.DISCONNECTED);
		});

		it('stays disconnected with an empty token, and reports no error', async () => {
			const onError = vi.fn();

			const { connectionState } = useLiveKitRoom({ ...CONNECTION, token: '', onError });
			await flushPromises();

			expect(mockRoom.connect).not.toHaveBeenCalled();
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.DISCONNECTED);
			expect(onError).not.toHaveBeenCalled();
		});

		it('fails without a server URL only once it has a token', async () => {
			const onError = vi.fn<(error: Error) => void>();
			const props = reactive({
				token: undefined as string | undefined,
				serverUrl: undefined as string | undefined,
				onError,
			});
			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			expect(onError).not.toHaveBeenCalled();

			props.token = 'mock-token';
			await flushPromises();

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);
			expect(onError.mock.calls[0]?.[0].message).toBe('no livekit url provided');
			expect(mockRoom.connect).not.toHaveBeenCalled();
		});

		it('passes the capture options of its props to the tracks that it turns on', async () => {
			useLiveKitRoom({
				...CONNECTION,
				audio: { deviceId: 'mic-2' },
				video: { deviceId: 'cam-2' },
				screen: { audio: true },
			});
			await nextTick();

			signalConnectedHandler();

			const local = mockRoom.localParticipant;
			expect(local.setMicrophoneEnabled).toHaveBeenCalledWith(true, { deviceId: 'mic-2' });
			expect(local.setCameraEnabled).toHaveBeenCalledWith(true, { deviceId: 'cam-2' });
			expect(local.setScreenShareEnabled).toHaveBeenCalledWith(true, { audio: true });
		});

		it('turns every track off that its props do not name', async () => {
			useLiveKitRoom(CONNECTION);
			await nextTick();

			signalConnectedHandler();

			const local = mockRoom.localParticipant;
			expect(local.setMicrophoneEnabled).toHaveBeenCalledExactlyOnceWith(false, undefined);
			expect(local.setCameraEnabled).toHaveBeenCalledExactlyOnceWith(false, undefined);
			expect(local.setScreenShareEnabled).toHaveBeenCalledExactlyOnceWith(false, undefined);
		});

		it('logs a track that it can not turn on, and passes the error to onError', async () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);
			const failure = new Error('NotAllowedError');
			const onError = vi.fn();
			mockRoom.localParticipant.setCameraEnabled.mockRejectedValueOnce(failure);
			const { connectionState } = useLiveKitRoom({ ...CONNECTION, video: true, onError });
			await flushPromises();

			signalConnectedHandler();
			await flushPromises();

			expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
			expect(warn).toHaveBeenCalledWith(failure);
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTED);
		});

		it('logs an audio output that the room can not switch to', async () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);
			const failure = new Error('NotFoundError');
			mockRoom.switchActiveDevice.mockRejectedValueOnce(failure);

			useLiveKitRoom({ ...CONNECTION, audioOutput: { deviceId: 'unplugged' } });
			await flushPromises();

			expect(warn).toHaveBeenCalledWith('Failed to switch the audio output:', failure);
		});

		it('asks the room for no audio output when the device has no id', async () => {
			useLiveKitRoom({ ...CONNECTION, audioOutput: { deviceId: '' } });
			useLiveKitRoom({ ...CONNECTION, audioOutput: true });
			await flushPromises();

			expect(mockRoom.switchActiveDevice).not.toHaveBeenCalled();
		});

		it('logs participants that it can not simulate, and does not connect', async () => {
			const error = vi.spyOn(log, 'error').mockImplementation(() => undefined);
			const failure = new Error('no audio context');
			mockRoom.simulateParticipants.mockRejectedValueOnce(failure);

			useLiveKitRoom({ ...CONNECTION, simulateParticipants: 2 });
			await flushPromises();

			expect(error).toHaveBeenCalledWith('Failed to simulate participants:', failure);
			expect(mockRoom.connect).not.toHaveBeenCalled();
		});

		it('says that it ignores the options for a room created outside', () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);

			useLiveKitRoom({
				...CONNECTION,
				room: mockRoom as unknown as Room,
				options: { adaptiveStream: true },
			});

			expect(warn).toHaveBeenCalledExactlyOnceWith(
				expect.stringContaining('options are ignored for a room created outside'),
			);
			expect(Room).not.toHaveBeenCalled();
		});

		it('disconnects the room when its component unmounts, and logs a failure', async () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);
			const failure = new Error('already closed');
			const wrapper = mount(
				defineComponent({
					setup() {
						useLiveKitRoom(CONNECTION);

						return () => null;
					},
				}),
			);
			await flushPromises();
			expect(mockRoom.disconnect).not.toHaveBeenCalled();
			mockRoom.disconnect.mockImplementation(() => Promise.reject(failure));

			wrapper.unmount();
			await flushPromises();

			expect(mockRoom.disconnect).toHaveBeenCalled();
			expect(warn).toHaveBeenCalledWith('Error during disconnection:', failure);
		});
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

	describe('with encryption', () => {
		let setKey: Mock<ExternalE2EEKeyProvider['setKey']>;
		let worker: { terminate: Mock<() => void> };
		let createWorker: Mock<() => Worker>;

		beforeEach(() => {
			setKey = vi.spyOn(ExternalE2EEKeyProvider.prototype, 'setKey').mockResolvedValue(undefined);
			worker = { terminate: vi.fn() };
			(Room as unknown as Mock).mockImplementation(function () {
				return { ...mockRoom };
			});
			createWorker = vi.fn(() => worker as unknown as Worker);
			mockRoom.setE2EEEnabled.mockImplementation(() => Promise.resolve(undefined));
			mockRoom.dispose.mockImplementation(() => Promise.resolve(undefined));
		});

		function encryption(key: RoomEncryptionOptions['key'] = 'passphrase'): RoomEncryptionOptions {
			return { key, worker: createWorker };
		}

		it('creates the room with the key provider and the worker', () => {
			useLiveKitRoom(encryptedProps({ encryption: encryption(), options: { dynacast: true } }));

			expect(Room).toHaveBeenCalledExactlyOnceWith({
				dynacast: true,
				encryption: { keyProvider: expect.any(ExternalE2EEKeyProvider) as unknown, worker },
			});
			expect(setKey).toHaveBeenCalledExactlyOnceWith('passphrase');
		});

		it('replaces the encryption of the options', () => {
			const other = { keyProvider: new BaseKeyProvider(), worker: createWorker() };

			useLiveKitRoom(
				encryptedProps({
					encryption: encryption(),
					// oxlint-disable-next-line typescript/no-deprecated
					options: { e2ee: other, encryption: other },
				}),
			);

			expect(Room).toHaveBeenCalledExactlyOnceWith({
				encryption: { keyProvider: expect.any(ExternalE2EEKeyProvider) as unknown, worker },
			});
		});

		it('connects after the key is set and the encryption is on', async () => {
			let keyIsSet!: () => void;
			setKey.mockReturnValue(
				new Promise((resolve) => {
					keyIsSet = resolve;
				}),
			);

			const { connectionState } = useLiveKitRoom(encryptedProps({ encryption: encryption() }));
			await flushPromises();
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTING);
			expect(mockRoom.setE2EEEnabled).not.toHaveBeenCalled();
			expect(mockRoom.connect).not.toHaveBeenCalled();

			keyIsSet();
			await flushPromises();
			expect(mockRoom.setE2EEEnabled).toHaveBeenCalledExactlyOnceWith(true);
			expect(mockRoom.connect).toHaveBeenCalledExactlyOnceWith(
				'wss://mock-server',
				'mock-token',
				undefined,
			);
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.CONNECTED);
		});

		it('does not connect when connect becomes false before the key is set', async () => {
			const props = encryptedProps({ encryption: encryption(), connect: true });

			useLiveKitRoom(props);
			props.connect = false;
			await flushPromises();

			expect(mockRoom.connect).not.toHaveBeenCalled();
		});

		it('never connects when the encryption fails', async () => {
			const error = new Error('no subtle crypto');
			const onEncryptionError = vi.fn();
			const onError = vi.fn();
			setKey.mockRejectedValue(error);

			const { connectionState } = useLiveKitRoom(
				encryptedProps({ encryption: encryption(), onEncryptionError, onError }),
			);
			await flushPromises();

			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);
			expect(onEncryptionError).toHaveBeenCalledExactlyOnceWith(error);
			expect(onError).not.toHaveBeenCalled();
			expect(mockRoom.connect).not.toHaveBeenCalled();
		});

		it('reports a browser without support, and has no room', () => {
			const error = new Error('unsupported browser');
			const onEncryptionError = vi.fn();
			(Room as unknown as Mock).mockImplementation(function () {
				throw error;
			});

			const { room, connectionState } = useLiveKitRoom(
				encryptedProps({ encryption: encryption(), onEncryptionError }),
			);

			expect(room.value).toBeUndefined();
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);
			expect(onEncryptionError).toHaveBeenCalledExactlyOnceWith(error);
			expect(worker.terminate).toHaveBeenCalledOnce();
		});

		it('fails with an empty key, and connects a new room when the key is set', async () => {
			const onEncryptionError = vi.fn();
			const props = encryptedProps({ encryption: encryption(''), onEncryptionError });

			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);
			expect(onEncryptionError).toHaveBeenCalledExactlyOnceWith(
				new Error('The encryption key is empty.'),
			);
			expect(mockRoom.connect).not.toHaveBeenCalled();

			props.encryption = encryption('passphrase');
			await flushPromises();
			expect(Room).toHaveBeenCalledTimes(2);
			expect(setKey).toHaveBeenLastCalledWith('passphrase');
		});

		it('leaves the room when the key becomes empty', async () => {
			const onEncryptionError = vi.fn();
			const props = encryptedProps({ encryption: encryption(), onEncryptionError });

			const { connectionState } = useLiveKitRoom(props);
			await flushPromises();
			props.encryption = encryption('');
			await flushPromises();

			expect(mockRoom.dispose).toHaveBeenCalledTimes(1);
			expect(connectionState.value).toBe(ROOM_CONNECTION_STATE.FAILED);
			expect(onEncryptionError).toHaveBeenCalledTimes(1);
			expect(mockRoom.connect).toHaveBeenCalledTimes(1);
		});

		it('replaces the shared key without a new room', async () => {
			const props = encryptedProps({ encryption: encryption('first') });

			useLiveKitRoom(props);
			await flushPromises();
			props.encryption = encryption('second');
			await flushPromises();

			expect(Room).toHaveBeenCalledTimes(1);
			expect(createWorker).toHaveBeenCalledTimes(1);
			expect(mockRoom.connect).toHaveBeenCalledTimes(1);
			expect(setKey.mock.calls).toEqual([['first'], ['second']]);
		});

		it('reports a new shared key that can not be set', async () => {
			const error = new Error('bad key');
			const onEncryptionError = vi.fn();
			const props = encryptedProps({ encryption: encryption('first'), onEncryptionError });

			useLiveKitRoom(props);
			await flushPromises();
			setKey.mockRejectedValue(error);
			props.encryption = encryption('second');
			await flushPromises();

			expect(onEncryptionError).toHaveBeenCalledExactlyOnceWith(error);
		});

		it('uses a key provider as it is, also from a reactive object', () => {
			const keyProvider = new BaseKeyProvider();

			useLiveKitRoom(
				reactive({
					token: undefined,
					serverUrl: undefined,
					encryption: encryption(keyProvider),
				}) as LiveKitRoomProps,
			);

			const [options] = (Room as unknown as Mock).mock.lastCall as [
				{ encryption: { keyProvider: BaseKeyProvider } },
			];
			expect(options.encryption.keyProvider).toBe(keyProvider);
			expect(setKey).not.toHaveBeenCalled();
		});

		it('disposes the room when the encryption changes and on unmount', async () => {
			const props = encryptedProps({ encryption: encryption() });
			const wrapper = mount(
				defineComponent({
					setup() {
						useLiveKitRoom(props);

						return () => null;
					},
				}),
			);

			props.encryption = encryption(new BaseKeyProvider());
			await flushPromises();
			expect(mockRoom.dispose).toHaveBeenCalledTimes(1);
			expect(createWorker).toHaveBeenCalledTimes(2);

			wrapper.unmount();
			expect(mockRoom.dispose).toHaveBeenCalledTimes(2);
		});

		it('logs a room that it can not dispose', async () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);
			const failure = new Error('the room is still connecting');
			const props = encryptedProps({ encryption: encryption() });
			useLiveKitRoom(props);
			await flushPromises();
			mockRoom.dispose.mockImplementation(() => Promise.reject(failure));

			props.encryption = undefined;
			await flushPromises();

			expect(warn).toHaveBeenCalledWith('Error while disposing the encrypted room:', failure);
		});

		it('connects without encryption when the prop is removed', async () => {
			const props = encryptedProps({ encryption: encryption() });

			useLiveKitRoom(props);
			await flushPromises();
			props.encryption = undefined;
			await flushPromises();

			expect(Room).toHaveBeenCalledTimes(2);
			expect(Room).toHaveBeenLastCalledWith(undefined);
			expect(mockRoom.connect).toHaveBeenCalledTimes(2);
		});

		it('ignores the encryption for a room created outside', async () => {
			const warn = vi.spyOn(log, 'warn').mockImplementation(() => undefined);

			useLiveKitRoom(
				encryptedProps({ encryption: encryption(), room: mockRoom as unknown as Room }),
			);
			await flushPromises();

			expect(Room).not.toHaveBeenCalled();
			expect(createWorker).not.toHaveBeenCalled();
			expect(mockRoom.setE2EEEnabled).not.toHaveBeenCalled();
			expect(warn).toHaveBeenCalledWith(expect.stringContaining('encryption is ignored'));
		});
	});
});
