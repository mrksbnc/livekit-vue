import type { TextStreamData } from '@livekit/components-core';
import * as componentsCore from '@livekit/components-core';
import { flushPromises, mount } from '@vue/test-utils';
import {
	BaseKeyProvider,
	ConnectionState,
	CryptorError,
	ExternalE2EEKeyProvider,
	ParticipantEvent,
	Room,
	RoomEvent,
	RpcError,
	serializers,
	TokenSource,
	Track,
	type LocalTrackPublication,
	type RpcInvocationData,
	type TokenSourceFetchOptions,
	type TokenSourceResponseObject,
} from 'livekit-client';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { defineComponent, effectScope, h, nextTick, ref, shallowRef, type EffectScope } from 'vue';

import { SessionProvider } from '#/components/index.ts';
import {
	agentStateFlags,
	isUseSession,
	MESSAGES_EVENT,
	SESSION_EVENT,
	useAgent,
	useEvents,
	useRpc,
	useSession,
	useSessionMessages,
	type UseAgent,
	type UseRpcProps,
	type UseSession,
	type UseSessionConfigurableOptions,
	type UseSessionEncryptionOptions,
} from '#/composables/index.ts';
import { useRoomContext } from '#/context/index.ts';

import { removeUserMedia, stubUserMedia, type FakeMediaStreamTrack } from '../../test/media.ts';

interface TestSession {
	readonly session: UseSession;
	readonly scope: EffectScope;
	readonly fetch: Mock<() => Promise<TokenSourceResponseObject>>;
}

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, setupTextStream: vi.fn(actual.setupTextStream) };
});

function base64url(value: object): string {
	return btoa(JSON.stringify(value)).replace(/=+$/u, '').replaceAll('+', '-').replaceAll('/', '_');
}

function token(agents = 0): string {
	const roomConfig =
		agents > 0 ? { agents: Array.from({ length: agents }, () => ({})) } : undefined;

	return `${base64url({ alg: 'HS256' })}.${base64url({ sub: 'me', video: { room: 'r' }, roomConfig })}.sig`;
}

function setState(room: Room, state: ConnectionState): void {
	Object.defineProperty(room, 'state', { value: state, configurable: true });
	room.emit(RoomEvent.ConnectionStateChanged, state);
}

function fakeRoom(): Room {
	const room = new Room();

	vi.spyOn(room, 'prepareConnection').mockResolvedValue(undefined);
	vi.spyOn(room, 'disconnect').mockImplementation(() => {
		setState(room, ConnectionState.Disconnected);

		return Promise.resolve();
	});
	vi.spyOn(room, 'connect').mockImplementation(() => {
		setState(room, ConnectionState.Connected);

		return Promise.resolve();
	});
	vi.spyOn(room.localParticipant, 'setMicrophoneEnabled').mockResolvedValue(undefined);

	return room;
}

function createSession(room: Room, agents = 0): TestSession {
	const fetch = vi.fn((): Promise<TokenSourceResponseObject> => {
		return Promise.resolve({ serverUrl: 'wss://example.test', participantToken: token(agents) });
	});
	const scope = effectScope();
	const session = scope.run(() => {
		return useSession(TokenSource.custom(fetch), {
			room,
			agentConnectTimeoutMilliseconds: 1000,
		});
	})!;

	return { session, scope, fetch };
}

function transcript(identity: string, id: string, text: string): TextStreamData {
	return {
		text,
		participantInfo: { identity },
		streamInfo: { id, topic: 'lk.transcription', timestamp: 0, attributes: {} },
	} as unknown as TextStreamData;
}

afterEach(() => {
	vi.useRealTimers();
});

describe('agentStateFlags', () => {
	it('derives the flags from the state', () => {
		expect(agentStateFlags('listening')).toEqual({
			isConnected: true,
			canListen: true,
			isFinished: false,
			isPending: false,
		});
		expect(agentStateFlags('pre-connect-buffering').canListen).toBe(true);
		expect(agentStateFlags('failed').isFinished).toBe(true);
		expect(agentStateFlags('initializing').isPending).toBe(true);
	});
});

describe('useSession', () => {
	it('prepares the connection when created', async () => {
		const room = fakeRoom();
		const { fetch } = createSession(room);

		await flushPromises();
		expect(fetch).toHaveBeenCalledOnce();
		expect(room.prepareConnection).toHaveBeenCalledWith('wss://example.test', token());
	});

	it('connects with a buffered microphone and ends', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);

		await session.start();
		expect(room.connect).toHaveBeenCalledWith('wss://example.test', token(), undefined);
		expect(room.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(true, undefined, {
			preConnectBuffer: true,
		});
		expect(session.isConnected.value).toBe(true);
		expect(session.connectionState.value).toBe(ConnectionState.Connected);

		await session.end();
		expect(session.isConnected.value).toBe(false);
		scope.stop();
	});

	it('emits connection state changes on its emitter', () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		const handler = vi.fn();

		scope.run(() => useEvents(session, SESSION_EVENT.CONNECTION_STATE_CHANGED, handler));
		setState(room, ConnectionState.Connecting);
		expect(handler).toHaveBeenCalledWith(ConnectionState.Connecting);
		scope.stop();
	});

	it('rejects a wait when the signal aborts', async () => {
		const { session } = createSession(fakeRoom());
		const controller = new AbortController();
		const waiting = session.waitUntilConnected(controller.signal);

		controller.abort();
		await expect(waiting).rejects.toThrow('signal aborted');
	});

	it('disconnects the room when the scope ends', () => {
		const room = fakeRoom();
		const { scope } = createSession(room);

		scope.stop();
		expect(room.disconnect).toHaveBeenCalled();
	});

	it('refreshes the token after a disconnect that end did not cause', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);

		await session.start();
		await flushPromises();
		fetch.mockClear();

		room.emit(RoomEvent.Disconnected);
		await flushPromises();
		expect(fetch).toHaveBeenCalledOnce();
		scope.stop();
	});

	it('refreshes the token once after a start that failed and one that worked', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);

		vi.mocked(room.connect).mockRejectedValueOnce(new Error('no route'));
		await expect(session.start()).rejects.toThrow('no route');
		await session.start();
		await flushPromises();
		fetch.mockClear();

		room.emit(RoomEvent.Disconnected);
		await flushPromises();
		expect(fetch).toHaveBeenCalledOnce();
		scope.stop();
	});
});

function publication(source: Track.Source): LocalTrackPublication {
	return { source } as unknown as LocalTrackPublication;
}

/** The room has these publications from now on, and says that one was published or unpublished. */
function setPublications(
	room: Room,
	publications: LocalTrackPublication[],
	event: ParticipantEvent.LocalTrackPublished | ParticipantEvent.LocalTrackUnpublished,
): void {
	vi.spyOn(room.localParticipant, 'getTrackPublications').mockReturnValue(publications);
	room.localParticipant.emit(event, publications[0] ?? publication(Track.Source.Unknown));
}

function invocation(payload: string, callerIdentity = 'agent'): RpcInvocationData {
	return { requestId: '1', callerIdentity, payload, responseTimeout: 1000 };
}

/** A session whose options a test gives, with the function that makes its tokens. */
function createWith(options: () => UseSessionConfigurableOptions): {
	session: UseSession;
	scope: EffectScope;
	fetch: Mock;
} {
	const fetch = vi.fn((_options: TokenSourceFetchOptions): TokenSourceResponseObject => {
		return { serverUrl: 'wss://example.test', participantToken: token() };
	});
	const scope = effectScope();
	const session = scope.run(() => useSession(TokenSource.custom(fetch), options))!;

	return { session, scope, fetch };
}

type Registered = (data: RpcInvocationData) => Promise<string>;

/** Registers a method, and returns how a test calls it as the room does. */
function registerMethod<Input, Output>(
	props: Omit<UseRpcProps<Input, Output>, 'session'>,
): {
	readonly call: Registered;
	readonly scope: EffectScope;
	readonly unregister: Mock;
} {
	const room = fakeRoom();
	const { session } = createSession(room);
	const registerRpcMethod = vi.spyOn(room, 'registerRpcMethod').mockImplementation(() => {});
	const unregister = vi.spyOn(room, 'unregisterRpcMethod').mockImplementation(() => {});
	const scope = effectScope();

	scope.run(() => useRpc<Input, Output>(Object.assign(props, { session })));

	return {
		call: (data) => {
			const registered = registerRpcMethod.mock.calls[0]?.[1];

			if (registered === undefined) {
				throw new Error('No method was registered');
			}

			return registered(data);
		},
		scope,
		unregister,
	};
}

/** How to call a method of a room that answers with the response, or fails with the error. */
function performer(response: string | Error): {
	readonly performWith: ReturnType<typeof useRpc>['performWith'];
	readonly performRpc: Mock;
} {
	const room = fakeRoom();
	const { session } = createSession(room);
	const performRpc = vi.spyOn(room.localParticipant, 'performRpc');

	if (typeof response === 'string') {
		performRpc.mockResolvedValue(response);
	} else {
		performRpc.mockRejectedValue(response);
	}

	return { performWith: effectScope().run(() => useRpc({ session }))!.performWith, performRpc };
}

/** The reason that a promise rejects with. */
function rejection(promise: Promise<unknown>): Promise<unknown> {
	return promise.then(
		() => {
			throw new Error('The promise did not reject');
		},
		(reason: unknown) => reason,
	);
}

describe('useSession: the tracks that a start publishes', () => {
	it('publishes the camera and the screen share that the start asks for, and no microphone', async () => {
		const room = fakeRoom();
		const setCamera = vi
			.spyOn(room.localParticipant, 'setCameraEnabled')
			.mockResolvedValue(undefined);
		const setScreenShare = vi
			.spyOn(room.localParticipant, 'setScreenShareEnabled')
			.mockResolvedValue(undefined);
		const { session, scope } = createSession(room);

		await session.start({
			tracks: {
				camera: { enabled: true, publishOptions: { simulcast: false } },
				screenShare: { enabled: true },
			},
		});

		expect(setCamera).toHaveBeenCalledExactlyOnceWith(true, undefined, { simulcast: false });
		expect(setScreenShare).toHaveBeenCalledExactlyOnceWith(true, undefined, {});
		expect(room.localParticipant.setMicrophoneEnabled).not.toHaveBeenCalled();
		scope.stop();
	});

	it('publishes no track that is off, with or without publish options', async () => {
		const room = fakeRoom();
		const setCamera = vi
			.spyOn(room.localParticipant, 'setCameraEnabled')
			.mockResolvedValue(undefined);
		const { session, scope } = createSession(room);

		await session.start({
			tracks: {
				microphone: { enabled: false, publishOptions: { preConnectBuffer: true } },
				camera: {},
			},
		});

		expect(room.localParticipant.setMicrophoneEnabled).not.toHaveBeenCalled();
		expect(setCamera).not.toHaveBeenCalled();
		expect(session.isConnected.value).toBe(true);
		scope.stop();
	});

	it('passes the connect options of the start to the room', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);

		await session.start({ roomConnectOptions: { autoSubscribe: false } });

		expect(room.connect).toHaveBeenCalledWith('wss://example.test', token(), {
			autoSubscribe: false,
		});
		scope.stop();
	});

	it('rejects the start when a track can not be published', async () => {
		const room = fakeRoom();
		vi.mocked(room.localParticipant.setMicrophoneEnabled).mockRejectedValue(
			new Error('NotAllowedError'),
		);
		const { session, scope } = createSession(room);

		await expect(session.start()).rejects.toThrow('NotAllowedError');
		scope.stop();
	});
});

describe('useSession: local tracks', () => {
	it('has no local track while the room is disconnected', () => {
		const room = fakeRoom();
		vi.spyOn(room.localParticipant, 'getTrackPublications').mockReturnValue([
			publication(Track.Source.Camera),
		]);
		const { session, scope } = createSession(room);

		expect(session.local.cameraTrack.value).toBeUndefined();
		expect(session.local.microphoneTrack.value).toBeUndefined();
		expect(session.local.screenShareTrack.value).toBeUndefined();
		scope.stop();
	});

	it('has the local tracks by their source, as they are published and unpublished', () => {
		const room = fakeRoom();
		const camera = publication(Track.Source.Camera);
		const microphone = publication(Track.Source.Microphone);
		const { session, scope } = createSession(room);
		setState(room, ConnectionState.Connected);

		expect(session.local.cameraTrack.value).toBeUndefined();

		setPublications(room, [microphone, camera], ParticipantEvent.LocalTrackPublished);

		expect(session.local.cameraTrack.value).toEqual({
			participant: room.localParticipant,
			publication: camera,
			source: Track.Source.Camera,
		});
		expect(session.local.microphoneTrack.value?.publication).toBe(microphone);
		expect(session.local.screenShareTrack.value).toBeUndefined();

		setPublications(room, [microphone], ParticipantEvent.LocalTrackUnpublished);

		expect(session.local.cameraTrack.value).toBeUndefined();
		expect(session.local.microphoneTrack.value?.publication).toBe(microphone);
		scope.stop();
	});

	it('keeps the local tracks while the room connects again, and drops them after it', () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		setState(room, ConnectionState.Connected);
		setPublications(
			room,
			[publication(Track.Source.ScreenShare)],
			ParticipantEvent.LocalTrackPublished,
		);

		setState(room, ConnectionState.Reconnecting);
		expect(session.isConnected.value).toBe(true);
		expect(session.local.screenShareTrack.value).toBeDefined();

		setState(room, ConnectionState.SignalReconnecting);
		expect(session.local.screenShareTrack.value).toBeDefined();

		setState(room, ConnectionState.Connecting);
		expect(session.isConnected.value).toBe(false);
		expect(session.local.screenShareTrack.value).toBeUndefined();

		setState(room, ConnectionState.Disconnected);
		expect(session.local.screenShareTrack.value).toBeUndefined();
		scope.stop();
	});

	it('stops following the publications when its scope ends', () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		setState(room, ConnectionState.Connected);

		scope.stop();
		vi.mocked(room.disconnect).mockClear();
		setPublications(room, [publication(Track.Source.Camera)], ParticipantEvent.LocalTrackPublished);

		expect(session.local.cameraTrack.value).toBeUndefined();
	});
});

describe('useSession: waits and starts', () => {
	it('resolves a wait for the state that the room already has', async () => {
		const { session, scope } = createSession(fakeRoom());

		await expect(session.waitUntilDisconnected()).resolves.toBeUndefined();
		scope.stop();
	});

	it('resolves a wait only when the room reaches the state', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		const reached = vi.fn();
		const waiting = session.waitUntilConnected().then(reached);

		setState(room, ConnectionState.Connecting);
		await flushPromises();
		expect(reached).not.toHaveBeenCalled();

		setState(room, ConnectionState.Connected);
		await waiting;
		expect(reached).toHaveBeenCalledOnce();
		scope.stop();
	});

	it('rejects a wait whose signal was aborted before', async () => {
		const { session, scope } = createSession(fakeRoom());

		await expect(session.waitUntilConnected(AbortSignal.abort())).rejects.toThrow('signal aborted');
		scope.stop();
	});

	it('leaves no listener on its emitter after a wait that was aborted', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		const controller = new AbortController();
		const waiting = session.waitUntilConnected(controller.signal);

		controller.abort();
		await expect(waiting).rejects.toThrow('signal aborted');

		expect(
			session.internal.emitter.emit(
				SESSION_EVENT.CONNECTION_STATE_CHANGED,
				ConnectionState.Connected,
			),
		).toBe(false);
		scope.stop();
	});

	it('waits for the room to disconnect before it connects again', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		setState(room, ConnectionState.Connected);

		const started = session.start();
		await flushPromises();
		expect(room.connect).not.toHaveBeenCalled();

		setState(room, ConnectionState.Disconnected);
		await started;
		expect(room.connect).toHaveBeenCalledOnce();
		scope.stop();
	});

	it('disconnects the room when the signal of a start aborts', async () => {
		const room = fakeRoom();
		const controller = new AbortController();
		let failConnect: ((error: Error) => void) | undefined;
		vi.mocked(room.connect).mockImplementation(() => {
			return new Promise<void>((_resolve, reject) => {
				failConnect = reject;
			});
		});
		vi.mocked(room.disconnect).mockImplementation(() => {
			failConnect?.(new Error('the connection was cancelled'));

			return Promise.resolve();
		});
		const { session, scope } = createSession(room);
		const started = session.start({ signal: controller.signal });
		await flushPromises();

		controller.abort();

		await expect(started).rejects.toThrow('the connection was cancelled');
		expect(room.disconnect).toHaveBeenCalledOnce();
		scope.stop();
	});

	it('rejects a start whose signal was aborted before, and connects nothing', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		fetch.mockClear();

		await expect(session.start({ signal: AbortSignal.abort() })).rejects.toThrow(
			'useSession().start() - signal aborted',
		);

		expect(fetch).not.toHaveBeenCalled();
		expect(room.connect).not.toHaveBeenCalled();
		expect(room.localParticipant.setMicrophoneEnabled).not.toHaveBeenCalled();
		expect(session.isConnected.value).toBe(false);
		scope.stop();
	});

	it('does not connect when the signal aborts while the token is on its way', async () => {
		const room = fakeRoom();
		const controller = new AbortController();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		let giveToken: (() => void) | undefined;
		fetch.mockImplementationOnce(() => {
			return new Promise<TokenSourceResponseObject>((resolve) => {
				giveToken = () => {
					resolve({ serverUrl: 'wss://example.test', participantToken: token() });
				};
			});
		});
		const started = session.start({ signal: controller.signal });
		await flushPromises();
		expect(giveToken).toBeDefined();

		controller.abort();
		giveToken?.();

		await expect(started).rejects.toThrow('useSession().start() - signal aborted');
		expect(room.connect).not.toHaveBeenCalled();
		scope.stop();
	});

	it('does not connect when the signal aborts while the start waits for the room', async () => {
		const room = fakeRoom();
		const controller = new AbortController();
		const { session, scope } = createSession(room);
		setState(room, ConnectionState.Connected);
		const started = session.start({ signal: controller.signal });
		await flushPromises();

		controller.abort();

		await expect(started).rejects.toThrow('signal aborted');

		setState(room, ConnectionState.Disconnected);
		await flushPromises();
		expect(room.connect).not.toHaveBeenCalled();
		scope.stop();
	});

	it('starts again after a start that its signal ended', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		await expect(session.start({ signal: AbortSignal.abort() })).rejects.toThrow('signal aborted');

		await session.start({ signal: new AbortController().signal });

		expect(room.connect).toHaveBeenCalledOnce();
		expect(session.isConnected.value).toBe(true);
		scope.stop();
	});

	it('leaves the room alone when the signal aborts after the start ended', async () => {
		const room = fakeRoom();
		const controller = new AbortController();
		const { session, scope } = createSession(room);
		await session.start({ signal: controller.signal });

		controller.abort();

		expect(room.disconnect).not.toHaveBeenCalled();
		expect(session.isConnected.value).toBe(true);
		scope.stop();
	});

	it('leaves the room alone when the signal aborts after a start that failed', async () => {
		const room = fakeRoom();
		const controller = new AbortController();
		vi.mocked(room.connect).mockRejectedValueOnce(new Error('no route'));
		const { session, scope } = createSession(room);
		await expect(session.start({ signal: controller.signal })).rejects.toThrow('no route');

		controller.abort();

		expect(room.disconnect).not.toHaveBeenCalled();
		scope.stop();
	});
});

describe('useSession: the token', () => {
	it('asks for the token with the options of the token only', async () => {
		const room = fakeRoom();
		const { scope, fetch } = createWith(() => {
			return {
				room,
				agentConnectTimeoutMilliseconds: 1000,
				roomName: 'lobby',
				participantName: 'Ada',
			};
		});
		await flushPromises();

		expect(fetch).toHaveBeenCalledExactlyOnceWith({ roomName: 'lobby', participantName: 'Ada' });
		scope.stop();
	});

	it('reads its options again for each token', async () => {
		const room = fakeRoom();
		const roomName = ref('lobby');
		const { session, scope, fetch } = createWith(() => {
			return { room, roomName: roomName.value };
		});
		await flushPromises();

		roomName.value = 'stage';
		await session.prepareConnection();

		expect(fetch).toHaveBeenLastCalledWith({ roomName: 'stage' });
		scope.stop();
	});

	it('asks a fixed token source without options', async () => {
		const room = fakeRoom();
		const fetch = vi.fn((): TokenSourceResponseObject => {
			return { serverUrl: 'wss://fixed.test', participantToken: token() };
		});
		const scope = effectScope();
		// The overload for a source that takes options also accepts a fixed source, by its shape.
		// oxlint-disable-next-line typescript/no-unsafe-class-instance-assignment
		const session = scope.run(() => useSession(TokenSource.literal(fetch), { room }))!;
		await flushPromises();

		await session.start();

		expect(fetch).toHaveBeenCalledWith();
		expect(room.prepareConnection).toHaveBeenCalledWith('wss://fixed.test', token());
		expect(room.connect).toHaveBeenCalledWith('wss://fixed.test', token(), undefined);
		scope.stop();
	});

	it('refreshes the token once when the session ends', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await session.start();
		await flushPromises();
		fetch.mockClear();

		await session.end();
		room.emit(RoomEvent.Disconnected);
		await flushPromises();

		expect(fetch).toHaveBeenCalledOnce();
		scope.stop();
	});

	it('logs a token that can not be refreshed, and starts again with a new one', async () => {
		const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		const failure = new Error('503');
		await session.start();
		await flushPromises();

		fetch.mockRejectedValueOnce(failure);
		setState(room, ConnectionState.Disconnected);
		room.emit(RoomEvent.Disconnected);
		await flushPromises();

		expect(warn).toHaveBeenCalledWith('useSession: token refresh failed', failure);

		await session.start();
		expect(session.isConnected.value).toBe(true);
		scope.stop();
	});

	it('logs a connection that it can not prepare', async () => {
		const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
		const room = fakeRoom();
		const failure = new Error('offline');
		vi.mocked(room.prepareConnection).mockRejectedValue(failure);

		const { scope } = createSession(room);
		await flushPromises();

		expect(warn).toHaveBeenCalledWith('useSession: Room.prepareConnection failed', failure);
		scope.stop();
	});

	it('rejects the start when the token can not be fetched, and connects nothing', async () => {
		vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();

		fetch.mockRejectedValueOnce(new Error('401'));

		await expect(session.start()).rejects.toThrow('401');
		expect(room.connect).not.toHaveBeenCalled();
		scope.stop();
	});

	it('logs a disconnect that fails when its scope ends', async () => {
		const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
		const room = fakeRoom();
		const failure = new Error('already closed');
		const { scope } = createSession(room);
		vi.mocked(room.disconnect).mockRejectedValue(failure);

		scope.stop();
		await flushPromises();

		expect(warn).toHaveBeenCalledWith('useSession: Room.disconnect failed', failure);
	});
});

describe('useSession: a start that gets no token', () => {
	beforeEach(() => {
		vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
	});

	it('disconnects the room, which ends the wait of the tracks that the start turned on', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		fetch.mockRejectedValueOnce(new Error('401'));

		await expect(session.start()).rejects.toThrow('401');

		expect(room.localParticipant.setMicrophoneEnabled).toHaveBeenCalledOnce();
		expect(room.disconnect).toHaveBeenCalledOnce();
		expect(room.connect).not.toHaveBeenCalled();
		scope.stop();
	});

	it('disconnects the room when the token can not be read', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		fetch.mockResolvedValueOnce({ serverUrl: 'wss://example.test', participantToken: 'no-token' });

		await expect(session.start()).rejects.toThrow();

		expect(room.disconnect).toHaveBeenCalledOnce();
		expect(room.connect).not.toHaveBeenCalled();
		scope.stop();
	});

	it('rejects only after the room has disconnected', async () => {
		const room = fakeRoom();
		let finishDisconnect: (() => void) | undefined;
		vi.mocked(room.disconnect).mockImplementation(() => {
			return new Promise<void>((resolve) => {
				finishDisconnect = resolve;
			});
		});
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		fetch.mockRejectedValueOnce(new Error('401'));
		const settled = vi.fn();

		const started = session.start();
		started.catch(settled);
		await flushPromises();

		expect(finishDisconnect).toBeDefined();
		expect(settled).not.toHaveBeenCalled();

		finishDisconnect?.();

		await expect(started).rejects.toThrow('401');
		scope.stop();
	});

	it('rejects with the error of the token when the disconnect fails too, and logs that', async () => {
		const room = fakeRoom();
		const failure = new Error('already closed');
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		fetch.mockRejectedValueOnce(new Error('401'));
		vi.mocked(room.disconnect).mockRejectedValueOnce(failure);

		await expect(session.start()).rejects.toThrow('401');

		expect(componentsCore.log.warn).toHaveBeenCalledWith(
			'useSession: Room.disconnect failed',
			failure,
		);
		scope.stop();
	});

	it('leaves a room alone that connects for another start', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		let failToken: ((error: Error) => void) | undefined;
		fetch.mockImplementationOnce(() => {
			return new Promise<TokenSourceResponseObject>((_resolve, reject) => {
				failToken = reject;
			});
		});
		const started = session.start();
		await flushPromises();

		setState(room, ConnectionState.Connecting);
		failToken?.(new Error('401'));

		await expect(started).rejects.toThrow('401');
		expect(room.disconnect).not.toHaveBeenCalled();
		scope.stop();
	});

	it('leaves the room to end a connection that fails', async () => {
		const room = fakeRoom();
		vi.mocked(room.connect).mockRejectedValueOnce(new Error('no route'));
		const { session, scope } = createSession(room);

		await expect(session.start()).rejects.toThrow('no route');

		expect(room.disconnect).not.toHaveBeenCalled();
		scope.stop();
	});

	it('starts again with a new token', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		fetch.mockRejectedValueOnce(new Error('401'));
		await expect(session.start()).rejects.toThrow('401');

		await session.start();

		expect(room.connect).toHaveBeenCalledOnce();
		expect(room.disconnect).toHaveBeenCalledOnce();
		expect(session.isConnected.value).toBe(true);
		scope.stop();
	});
});

/** A room of the client that reaches no server. Only the test decides what its token source gives. */
function clientRoom(): Room {
	const room = new Room();

	vi.spyOn(room, 'prepareConnection').mockResolvedValue(undefined);

	return room;
}

/** The token of the next start does not come until the test calls the function that this returns. */
function holdToken(fetch: TestSession['fetch']): (error: Error) => void {
	let failToken: ((error: Error) => void) | undefined;

	fetch.mockImplementationOnce(() => {
		return new Promise<TokenSourceResponseObject>((_resolve, reject) => {
			failToken = reject;
		});
	});

	return (error) => {
		failToken?.(error);
	};
}

function states(tracks: FakeMediaStreamTrack[]): string[] {
	return tracks.map((track) => {
		return `${track.kind} ${track.readyState}`;
	});
}

describe('useSession with a room of the client: a start that gets no token', () => {
	beforeEach(() => {
		vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});
	});

	afterEach(() => {
		removeUserMedia();
	});

	it('stops the microphone that the start turned on', async () => {
		const captured = stubUserMedia();
		const { session, scope, fetch } = createSession(clientRoom());
		await flushPromises();
		const failToken = holdToken(fetch);
		const started = session.start();
		await flushPromises();
		expect(states(captured)).toEqual(['audio live']);

		failToken(new Error('401'));

		await expect(started).rejects.toThrow('401');
		await flushPromises();
		expect(states(captured)).toEqual(['audio ended']);
		scope.stop();
	});

	it('stops a microphone that the browser gives after the start failed', async () => {
		let giveMicrophone: (() => void) | undefined;
		const captured = stubUserMedia(
			new Promise<void>((resolve) => {
				giveMicrophone = resolve;
			}),
		);
		const { session, scope, fetch } = createSession(clientRoom());
		await flushPromises();
		fetch.mockRejectedValueOnce(new Error('401'));

		await expect(session.start()).rejects.toThrow('401');
		expect(captured).toEqual([]);

		giveMicrophone?.();
		await flushPromises();

		expect(states(captured)).toEqual(['audio ended']);
		scope.stop();
	});

	it('stops the camera that the start turned on', async () => {
		const captured = stubUserMedia();
		const { session, scope, fetch } = createSession(clientRoom());
		await flushPromises();
		const failToken = holdToken(fetch);
		const started = session.start({ tracks: { camera: { enabled: true } } });
		await flushPromises();
		expect(states(captured)).toEqual(['video live']);

		failToken(new Error('401'));

		await expect(started).rejects.toThrow('401');
		await flushPromises();
		expect(states(captured)).toEqual(['video ended']);
		scope.stop();
	});
});

/** The next token waits until the test gives it. */
function holdNextToken(fetch: TestSession['fetch']): () => void {
	let giveToken: ((response: TokenSourceResponseObject) => void) | undefined;

	fetch.mockImplementationOnce(() => {
		return new Promise<TokenSourceResponseObject>((resolve) => {
			giveToken = resolve;
		});
	});

	return () => {
		giveToken?.({ serverUrl: 'wss://example.test', participantToken: token() });
	};
}

describe('useSession: a session that ends while the token of a start is on its way', () => {
	it('does not connect after end', async () => {
		const room = fakeRoom();
		const { session, fetch } = createSession(room);
		await flushPromises();
		const giveToken = holdNextToken(fetch);
		const outcome = expect(session.start()).rejects.toThrow(
			'useSession().start() - the session ended',
		);
		await flushPromises();

		await session.end();
		giveToken();
		await outcome;

		expect(room.connect).not.toHaveBeenCalled();
		expect(session.connectionState.value).toBe(ConnectionState.Disconnected);
	});

	it('does not connect after its scope ended', async () => {
		const room = fakeRoom();
		const { session, scope, fetch } = createSession(room);
		await flushPromises();
		const giveToken = holdNextToken(fetch);
		const outcome = expect(session.start()).rejects.toThrow(
			'useSession().start() - the session ended',
		);
		await flushPromises();

		scope.stop();
		giveToken();
		await outcome;

		expect(room.connect).not.toHaveBeenCalled();
	});

	it('does not connect when its scope ends while a start waits for the room to disconnect', async () => {
		const room = fakeRoom();

		setState(room, ConnectionState.Connected);
		// The room is still on its way down when the scope ends.
		vi.mocked(room.disconnect).mockResolvedValue(undefined);

		const { session, scope } = createSession(room);
		const outcome = expect(session.start()).rejects.toThrow(
			'useSession().start() - the session ended',
		);
		await flushPromises();

		scope.stop();
		await outcome;

		expect(room.connect).not.toHaveBeenCalled();
	});

	it('does not start again after its scope ended', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);

		scope.stop();

		await expect(session.start()).rejects.toThrow('useSession().start() - the session ended');
		expect(room.connect).not.toHaveBeenCalled();
	});

	it('does not disconnect the room of a start that follows the end', async () => {
		const room = fakeRoom();
		const { session, fetch } = createSession(room);
		await flushPromises();
		const giveFirstToken = holdNextToken(fetch);
		const first = expect(session.start()).rejects.toThrow(
			'useSession().start() - the session ended',
		);
		await flushPromises();
		await session.end();
		await flushPromises();
		const giveSecondToken = holdNextToken(fetch);
		const second = session.start();
		await flushPromises();
		vi.mocked(room.disconnect).mockClear();

		giveFirstToken();
		await first;

		// A disconnect would end the wait of the tracks that the second start turned on.
		expect(room.disconnect).not.toHaveBeenCalled();

		giveSecondToken();
		await second;

		expect(room.connect).toHaveBeenCalledOnce();
		expect(session.connectionState.value).toBe(ConnectionState.Connected);
	});

	it('starts again after end', async () => {
		const room = fakeRoom();
		const { session } = createSession(room);
		await session.start();
		await session.end();

		await session.start();

		expect(room.connect).toHaveBeenCalledTimes(2);
		expect(session.connectionState.value).toBe(ConnectionState.Connected);
	});
});

describe('useSession: events and its type guard', () => {
	it('emits an error of the media devices on its emitter', () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		const handler = vi.fn();
		const failure = new Error('NotFoundError');
		scope.run(() => useEvents(session, SESSION_EVENT.MEDIA_DEVICES_ERROR, handler));

		room.emit(RoomEvent.MediaDevicesError, failure);

		expect(handler).toHaveBeenCalledExactlyOnceWith(failure);
		scope.stop();
	});

	it('emits nothing after its scope ended', () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		const handler = vi.fn();
		session.internal.emitter.on(SESSION_EVENT.CONNECTION_STATE_CHANGED, handler);

		scope.stop();
		handler.mockClear();
		room.emit(RoomEvent.ConnectionStateChanged, ConnectionState.Connecting);

		expect(handler).not.toHaveBeenCalled();
		expect(session.connectionState.value).toBe(ConnectionState.Disconnected);
	});

	it('knows a session from other values', () => {
		const { session, scope } = createSession(fakeRoom());

		expect(isUseSession(session)).toBe(true);
		expect(isUseSession(null)).toBe(false);
		expect(isUseSession(undefined)).toBe(false);
		expect(isUseSession('session')).toBe(false);
		expect(isUseSession({})).toBe(false);
		expect(isUseSession({ room: session.room })).toBe(false);
		expect(isUseSession({ room: session.room, connectionState: session.connectionState })).toBe(
			false,
		);
		scope.stop();
	});
});

describe('useSession with encryption', () => {
	const key = 'passphrase';
	const postMessage = vi.fn<(message: unknown) => void>();
	const worker = { postMessage, terminate: vi.fn() } as unknown as Worker;
	const enableMessage = {
		kind: 'enable',
		data: { enabled: true, participantIdentity: '', local: true },
	};

	let scope: EffectScope;
	let setKey: Mock<ExternalE2EEKeyProvider['setKey']>;

	beforeEach(() => {
		vi.stubGlobal('RTCRtpScriptTransform', vi.fn());
		vi.spyOn(Room.prototype, 'prepareConnection').mockResolvedValue(undefined);
		setKey = vi.spyOn(ExternalE2EEKeyProvider.prototype, 'setKey').mockResolvedValue(undefined);
		scope = effectScope();
	});

	afterEach(() => {
		scope.stop();
		postMessage.mockClear();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	function encryptedSession(options: () => UseSessionConfigurableOptions): UseSession {
		const tokenSource = TokenSource.custom(() => {
			return Promise.resolve({ serverUrl: 'wss://example.test', participantToken: token() });
		});

		return scope.run(() => useSession(tokenSource, options))!;
	}

	it('creates a room without encryption by default', () => {
		const { room } = encryptedSession(() => ({}));

		expect(room.options.encryption).toBeUndefined();
		expect(room.hasE2EESetup).toBe(false);
	});

	it.each([
		['a passphrase', key],
		['random bytes', new ArrayBuffer(16)],
	])('encrypts with %s', async (_name, sharedKey) => {
		const { room } = encryptedSession(() => ({ encryption: { key: sharedKey, worker } }));

		await flushPromises();

		expect(room.hasE2EESetup).toBe(true);
		expect(room.options.encryption).toEqual({
			keyProvider: expect.any(ExternalE2EEKeyProvider) as unknown,
			worker,
		});
		expect(setKey).toHaveBeenCalledExactlyOnceWith(sharedKey);
		expect(postMessage).toHaveBeenCalledWith(enableMessage);
	});

	it('encrypts with a key provider', async () => {
		const keyProvider = new BaseKeyProvider();
		const { room } = encryptedSession(() => ({ encryption: { key: keyProvider, worker } }));

		await flushPromises();

		expect(room.options.encryption).toEqual({ keyProvider, worker });
		expect(setKey).not.toHaveBeenCalled();
		expect(postMessage).toHaveBeenCalledWith(enableMessage);
	});

	it('encrypts with a manager', async () => {
		const setup = vi.fn<(room: Room) => void>();
		const setLocalParticipantCryptorEnabled = vi.fn<(enabled: boolean) => void>();
		const e2eeManager = {
			isEnabled: false,
			isDataChannelEncryptionEnabled: false,
			on: vi.fn(),
			off: vi.fn(),
			setup,
			setupEngine: vi.fn(),
			setLocalParticipantCryptorEnabled,
		} as unknown as NonNullable<UseSessionEncryptionOptions['e2eeManager']>;
		const { room } = encryptedSession(() => ({ encryption: { e2eeManager } }));

		await flushPromises();

		expect(setup).toHaveBeenCalledExactlyOnceWith(room);
		expect(setLocalParticipantCryptorEnabled).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('sets a new key on the same room', async () => {
		const options = shallowRef({ encryption: { key: 'first', worker } });
		const { room } = encryptedSession(() => options.value);
		const { encryption } = room.options;

		options.value = { encryption: { key: 'second', worker } };
		await nextTick();

		expect(setKey.mock.calls).toEqual([['first'], ['second']]);
		expect(room.options.encryption).toBe(encryption);
	});

	it('turns the encryption off and on', async () => {
		const session = encryptedSession(() => ({ encryption: { key, worker } }));
		const setE2EEEnabled = vi.spyOn(session.room, 'setE2EEEnabled').mockResolvedValue(undefined);

		await session.setEncryptionEnabled(false);
		await session.setEncryptionEnabled(true);

		expect(setE2EEEnabled.mock.calls).toEqual([[false], [true]]);
	});

	it('emits an encryption error', () => {
		const session = encryptedSession(() => ({ encryption: { key, worker } }));
		const listener = vi.fn();
		const error = new CryptorError('missing key');

		session.internal.emitter.on(SESSION_EVENT.ENCRYPTION_ERROR, listener);
		session.room.emit(RoomEvent.EncryptionError, error);

		expect(listener).toHaveBeenCalledExactlyOnceWith(error);
	});

	it('logs a key that can not be set', async () => {
		const error = new Error('bad key');
		const logError = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => undefined);

		setKey.mockRejectedValue(error);
		encryptedSession(() => ({ encryption: { key, worker } }));
		await flushPromises();

		expect(logError).toHaveBeenCalledExactlyOnceWith(error);
	});
});

describe('useAgent', () => {
	it('fails when no agent joins in time', async () => {
		vi.useFakeTimers();
		const room = fakeRoom();
		const { session, scope } = createSession(room);
		const agent = session.internal.agent;

		expect(agent.state.value).toBe('disconnected');

		setState(room, ConnectionState.Connected);
		await nextTick();
		expect(agent.state.value).toBe('connecting');
		expect(agent.isPending.value).toBe(true);

		vi.advanceTimersByTime(1000);
		await nextTick();
		expect(agent.state.value).toBe('failed');
		expect(agent.failureReasons.value).toEqual(['Agent did not join the room.']);
		await expect(agent.waitUntilFinished()).resolves.toBeUndefined();

		setState(room, ConnectionState.Disconnected);
		await nextTick();
		expect(agent.state.value).toBe('disconnected');
		scope.stop();
	});

	it('rejects the start of a session whose agent does not join', async () => {
		vi.useFakeTimers();
		const room = fakeRoom();
		const { session, scope } = createSession(room, 1);
		const started = session.start();
		const outcome = vi.fn();

		started.then(() => {
			outcome('started');
		}, outcome);
		await vi.advanceTimersByTimeAsync(1000);

		expect(outcome).toHaveBeenCalledWith(
			new Error('useAgent().waitUntilConnected - Agent did not join the room.'),
		);
		scope.stop();
	});

	it('rejects the start of a session whose agent failed before its tracks were published', async () => {
		vi.useFakeTimers();
		const room = fakeRoom();
		const published = Promise.withResolvers<undefined>();

		vi.mocked(room.localParticipant.setMicrophoneEnabled).mockReturnValue(published.promise);

		const { session, scope } = createSession(room, 1);
		const outcome = vi.fn();

		session.start().then(() => {
			outcome('started');
		}, outcome);
		await vi.advanceTimersByTimeAsync(1000);

		expect(session.internal.agent.state.value).toBe('failed');
		expect(outcome).not.toHaveBeenCalled();

		published.resolve(undefined);
		await vi.advanceTimersByTimeAsync(0);

		expect(outcome).toHaveBeenCalledWith(
			new Error('useAgent().waitUntilConnected - Agent did not join the room.'),
		);
		scope.stop();
	});

	it('rejects the start of a session that ends before its agent connected', async () => {
		const room = fakeRoom();
		const { session } = createSession(room, 1);
		const outcome = expect(session.start()).rejects.toThrow(
			'useSession().start() - the room disconnected before the agent connected',
		);
		await flushPromises();
		expect(session.connectionState.value).toBe(ConnectionState.Connected);

		await session.end();

		await outcome;
	});

	it('rejects the start of a session whose scope ends before its agent connected', async () => {
		const room = fakeRoom();
		const { session, scope } = createSession(room, 1);
		const outcome = expect(session.start()).rejects.toThrow(
			'useSession().start() - the room disconnected before the agent connected',
		);
		await flushPromises();
		expect(session.connectionState.value).toBe(ConnectionState.Connected);

		scope.stop();

		await outcome;
		expect(room.disconnect).toHaveBeenCalled();
		expect(session.connectionState.value).toBe(ConnectionState.Disconnected);
	});

	it('rejects the start of a session whose room disconnects before its agent connected', async () => {
		const room = fakeRoom();
		const { session } = createSession(room, 1);
		const outcome = expect(session.start()).rejects.toThrow(
			'useSession().start() - the room disconnected before the agent connected',
		);
		await flushPromises();

		setState(room, ConnectionState.Disconnected);

		await outcome;
	});

	it('keeps the error of the signal when it aborts the wait for the agent', async () => {
		const room = fakeRoom();
		const { session } = createSession(room, 1);
		const controller = new AbortController();
		const outcome = expect(session.start({ signal: controller.signal })).rejects.toThrow(
			'useAgent().waitUntilConnected - signal aborted',
		);
		await flushPromises();

		controller.abort();

		await outcome;
	});

	it('leaves no listener of a wait for the agent that ended', async () => {
		const room = fakeRoom();
		const { session } = createSession(room, 1);
		const agentOff = vi.spyOn(session.internal.agent.internal.emitter, 'off');
		const sessionOff = vi.spyOn(session.internal.emitter, 'off');
		const outcome = expect(session.start()).rejects.toThrow();
		await flushPromises();

		await session.end();
		await outcome;

		expect(agentOff).toHaveBeenCalledWith('stateChanged', expect.any(Function));
		expect(sessionOff).toHaveBeenCalledWith('connectionStateChanged', expect.any(Function));
	});

	it('reads the session from a SessionProvider', () => {
		const room = fakeRoom();
		const { session } = createSession(room);
		let agent: UseAgent | undefined;
		let providedRoom: Room | undefined;
		const Child = defineComponent({
			setup() {
				agent = useAgent();
				providedRoom = useRoomContext().value;

				return () => null;
			},
		});

		mount(SessionProvider, { props: { session }, slots: { default: () => h(Child) } });
		expect(agent).toBe(session.internal.agent);
		expect(providedRoom).toBe(room);
	});
});

describe('useSessionMessages', () => {
	it('turns transcriptions into user and agent messages and announces them', async () => {
		const room = fakeRoom();

		Object.defineProperty(room, 'state', { value: ConnectionState.Connected, configurable: true });
		Object.defineProperty(room.localParticipant, 'identity', { value: 'me', configurable: true });

		const subject = new BehaviorSubject<TextStreamData[]>([transcript('me', 's1', 'hello')]);

		vi.mocked(componentsCore.setupTextStream).mockReturnValue(subject);

		const { session, scope } = createSession(room);
		const received = vi.fn();
		const { messages } = scope.run(() => {
			const result = useSessionMessages(session);

			useEvents(result, MESSAGES_EVENT.MESSAGE_RECEIVED, received);

			return result;
		})!;

		await nextTick();

		subject.next([transcript('me', 's1', 'hello'), transcript('agent', 's2', 'hi there')]);
		await nextTick();
		expect(
			messages.value.map((message) => [message.type, 'message' in message ? message.message : '']),
		).toEqual([
			['userTranscript', 'hello'],
			['agentTranscript', 'hi there'],
		]);
		expect(messages.value[0]?.from).toBe(room.localParticipant);
		expect(received).toHaveBeenCalledTimes(2);
		scope.stop();
	});

	it('announces a message again when its id comes back after the list was empty', async () => {
		const room = fakeRoom();

		Object.defineProperty(room, 'state', { value: ConnectionState.Connected, configurable: true });

		const subject = new BehaviorSubject<TextStreamData[]>([transcript('agent', 's1', 'hello')]);

		vi.mocked(componentsCore.setupTextStream).mockReturnValue(subject);

		const { session, scope } = createSession(room);
		const received = vi.fn();

		scope.run(() => {
			useEvents(useSessionMessages(session), MESSAGES_EVENT.MESSAGE_RECEIVED, received);
		});
		await nextTick();
		expect(received).toHaveBeenCalledTimes(1);

		// The session ends, and the next one starts its ids from the beginning.
		subject.next([]);
		await nextTick();
		subject.next([transcript('agent', 's1', 'hello again')]);
		await nextTick();

		expect(received).toHaveBeenCalledTimes(2);
		scope.stop();
	});
});

describe('useRpc', () => {
	it('registers the method for the scope and parses JSON', async () => {
		const room = fakeRoom();
		const { session } = createSession(room);
		const register = vi.spyOn(room, 'registerRpcMethod').mockImplementation(() => {});
		const unregister = vi.spyOn(room, 'unregisterRpcMethod').mockImplementation(() => {});
		const handler = vi.fn((payload: { n: number }) => {
			return Promise.resolve({ doubled: payload.n * 2 });
		});
		const scope = effectScope();

		scope.run(() => useRpc({ session, method: 'double', handler }));
		expect(register).toHaveBeenCalledWith('double', expect.any(Function));

		const registered = register.mock.calls[0]![1];
		const reply = await registered({
			requestId: '1',
			callerIdentity: 'agent',
			payload: '{"n":2}',
			responseTimeout: 1000,
		});

		expect(reply).toBe('{"doubled":4}');

		scope.stop();
		expect(unregister).toHaveBeenCalledWith('double');
	});

	it('rejects callers other than fromIdentity', async () => {
		const room = fakeRoom();
		const { session } = createSession(room);
		const register = vi.spyOn(room, 'registerRpcMethod').mockImplementation(() => {});

		effectScope().run(() =>
			useRpc({
				session,
				method: 'secret',
				handler: () => Promise.resolve('ok'),
				fromIdentity: 'agent',
			}),
		);

		const registered = register.mock.calls[0]![1];

		await expect(
			registered({ requestId: '1', callerIdentity: 'other', payload: '""', responseTimeout: 1 }),
		).rejects.toMatchObject({ code: 1400 });
	});

	it('serializes the payload and parses the response', async () => {
		const room = fakeRoom();
		const { session } = createSession(room);
		const performRpc = vi
			.spyOn(room.localParticipant, 'performRpc')
			.mockResolvedValue('{"ok":true}');
		const { perform, performWith } = effectScope().run(() => useRpc({ session }))!;

		const reply = await performWith(
			{ destinationIdentity: 'agent', method: 'm', payload: { a: 1 } },
			serializers.json<{ ok: boolean }, { a: number }>(),
		);

		expect(performRpc).toHaveBeenCalledWith(
			expect.objectContaining({ method: 'm', payload: '{"a":1}' }),
		);
		expect(reply).toEqual({ ok: true });

		await perform({ destinationIdentity: 'agent', method: 'raw', payload: 'plain' });
		expect(performRpc).toHaveBeenLastCalledWith(
			expect.objectContaining({ method: 'raw', payload: 'plain' }),
		);
	});

	describe('a method that it registered', () => {
		it('gives the handler the parsed payload and the call, for the caller that it names', async () => {
			const handler = vi.fn((payload: { n: number }) => Promise.resolve(payload.n + 1));
			const { call } = registerMethod({ method: 'next', handler, fromIdentity: 'agent' });
			const data = invocation('{"n":1}', 'agent');

			await expect(call(data)).resolves.toBe('2');
			expect(handler).toHaveBeenCalledExactlyOnceWith({ n: 1 }, data);
		});

		it('rejects a payload that can not be parsed, and does not call the handler', async () => {
			const handler = vi.fn(() => Promise.resolve('never'));
			const { call } = registerMethod({ method: 'm', handler });

			const error = await rejection(call(invocation('{not json')));

			expect(error).toHaveProperty('code', RpcError.ErrorCode.APPLICATION_ERROR);
			expect(error).toHaveProperty(
				'data',
				expect.stringContaining('Failed to parse RPC payload: '),
			);
			expect(handler).not.toHaveBeenCalled();
		});

		it('rejects a result that can not be serialized', async () => {
			const circular: { self?: unknown } = {};
			circular.self = circular;
			const { call } = registerMethod({ method: 'm', handler: () => Promise.resolve(circular) });

			const error = await rejection(call(invocation('null')));

			expect(error).toHaveProperty('code', RpcError.ErrorCode.APPLICATION_ERROR);
			expect(error).toHaveProperty(
				'data',
				expect.stringContaining('Failed to serialize RPC response: '),
			);
		});

		it('names a failure of the serializer that is no error', async () => {
			const serializer = serializers.custom<string, string>({
				parse: () => {
					// A serializer of an app can throw any value.
					// oxlint-disable-next-line no-throw-literal, typescript/only-throw-error
					throw 'unknown encoding';
				},
				serialize: (value) => value,
			});
			const { call } = registerMethod({
				method: 'm',
				handler: (payload: string) => Promise.resolve(payload),
				serializer,
			});

			await expect(call(invocation('x'))).rejects.toMatchObject({
				data: 'Failed to parse RPC payload: unknown encoding',
			});
		});

		it('uses the serializer of its prop in both directions', async () => {
			const serializer = serializers.custom<number, number>({
				parse: (raw) => Number.parseInt(raw, 16),
				serialize: (value) => value.toString(16),
			});
			const { call } = registerMethod({
				method: 'double',
				handler: (payload: number) => Promise.resolve(payload * 2),
				serializer,
			});

			await expect(call(invocation('ff'))).resolves.toBe('1fe');
		});

		it('passes the error of the handler on as it is', async () => {
			const failure = new RpcError(2000, 'The agent is busy');
			const { call } = registerMethod({ method: 'm', handler: () => Promise.reject(failure) });

			await expect(call(invocation('null'))).rejects.toBe(failure);
		});

		it('says that the method is not supported when its handler is gone', async () => {
			const props: { method: string; handler?: () => Promise<string> } = {
				method: 'm',
				handler: () => Promise.resolve('ok'),
			};
			const { call } = registerMethod(props);

			props.handler = undefined;

			await expect(call(invocation('null'))).rejects.toMatchObject({
				code: RpcError.ErrorCode.UNSUPPORTED_METHOD,
			});
		});

		it('checks the caller before it reads the payload', async () => {
			const handler = vi.fn(() => Promise.resolve('secret'));
			const { call } = registerMethod({ method: 'm', handler, fromIdentity: 'agent' });

			await expect(call(invocation('{not json', 'stranger'))).rejects.toMatchObject({
				code: RpcError.ErrorCode.UNSUPPORTED_METHOD,
				data: 'Method not available for caller stranger',
			});
			expect(handler).not.toHaveBeenCalled();
		});

		it('registers nothing without a method or without a handler', () => {
			const room = fakeRoom();
			const { session } = createSession(room);
			const registerRpcMethod = vi.spyOn(room, 'registerRpcMethod').mockImplementation(() => {});
			const unregister = vi.spyOn(room, 'unregisterRpcMethod').mockImplementation(() => {});
			const scope = effectScope();

			scope.run(() => {
				useRpc({ session });
				useRpc({ session, method: 'no-handler' });
				useRpc({ session, handler: () => Promise.resolve('no-method') });
			});
			scope.stop();

			expect(registerRpcMethod).not.toHaveBeenCalled();
			expect(unregister).not.toHaveBeenCalled();
		});
	});

	describe('a call with a serializer', () => {
		it('passes the target and the timeout of the call on', async () => {
			const { performWith, performRpc } = performer('"pong"');

			await performWith(
				{ destinationIdentity: 'agent', method: 'ping', payload: 'ping', responseTimeout: 2500 },
				serializers.json<string, string>(),
			);

			expect(performRpc).toHaveBeenCalledExactlyOnceWith({
				destinationIdentity: 'agent',
				method: 'ping',
				payload: '"ping"',
				responseTimeout: 2500,
			});
		});

		it('rejects a payload that can not be serialized, and calls nothing', async () => {
			const { performWith, performRpc } = performer('null');

			const error = await rejection(
				performWith(
					{ destinationIdentity: 'agent', method: 'm', payload: 1n },
					serializers.json<null, bigint>(),
				),
			);

			expect(error).toHaveProperty('code', RpcError.ErrorCode.APPLICATION_ERROR);
			expect(error).toHaveProperty(
				'data',
				expect.stringContaining('Failed to serialize RPC payload: '),
			);
			expect(performRpc).not.toHaveBeenCalled();
		});

		it('rejects a response that can not be parsed', async () => {
			const { performWith } = performer('not json');

			const error = await rejection(
				performWith(
					{ destinationIdentity: 'agent', method: 'm', payload: null },
					serializers.json<{ ok: boolean }, null>(),
				),
			);

			expect(error).toHaveProperty('code', RpcError.ErrorCode.APPLICATION_ERROR);
			expect(error).toHaveProperty(
				'data',
				expect.stringContaining('Failed to parse RPC response: '),
			);
		});

		it('passes the error of the call on as it is', async () => {
			const failure = RpcError.builtIn('RESPONSE_TIMEOUT');
			const { performWith } = performer(failure);

			await expect(
				performWith(
					{ destinationIdentity: 'agent', method: 'm', payload: null },
					serializers.json<null, null>(),
				),
			).rejects.toBe(failure);
		});
	});
});
