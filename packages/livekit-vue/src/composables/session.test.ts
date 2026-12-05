import type { TextStreamData } from '@livekit/components-core';
import * as componentsCore from '@livekit/components-core';
import { flushPromises, mount } from '@vue/test-utils';
import {
	BaseKeyProvider,
	ConnectionState,
	CryptorError,
	ExternalE2EEKeyProvider,
	Room,
	RoomEvent,
	serializers,
	TokenSource,
	type TokenSourceResponseObject,
} from 'livekit-client';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { defineComponent, effectScope, h, nextTick, shallowRef, type EffectScope } from 'vue';

import { SessionProvider } from '#/components/index.ts';
import {
	agentStateFlags,
	MESSAGES_EVENT,
	SESSION_EVENT,
	useAgent,
	useEvents,
	useRpc,
	useSession,
	useSessionMessages,
	type UseAgent,
	type UseSession,
	type UseSessionConfigurableOptions,
	type UseSessionEncryptionOptions,
} from '#/composables/index.ts';
import { useRoomContext } from '#/context/index.ts';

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
});
