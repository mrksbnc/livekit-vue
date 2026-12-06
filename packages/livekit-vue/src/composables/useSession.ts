import { log, type TrackReference } from '@livekit/components-core';
import { useEventListener } from '@vueuse/core';
import {
	ConnectionState,
	decodeTokenPayload,
	ExternalE2EEKeyProvider,
	ParticipantEvent,
	Room,
	RoomEvent,
	TokenSourceConfigurable,
	Track,
	type BaseE2EEManager,
	type BaseKeyProvider,
	type E2EEOptions,
	type LocalParticipant,
	type RoomConnectOptions,
	type TokenSourceFetchOptions,
	type TokenSourceFixed,
	type TokenSourceResponseObject,
	type TrackPublication,
	type TrackPublishOptions,
} from 'livekit-client';
import {
	computed,
	getCurrentScope,
	onScopeDispose,
	readonly,
	shallowRef,
	toValue,
	watch,
	type ComputedRef,
	type MaybeRefOrGetter,
	type Ref,
} from 'vue';

import { useMaybeRoomContext } from '#/context/room.context.ts';
import { isBrowser, isSharedKey, TypedEmitter, waitForValue } from '#/internal/index.ts';

import {
	createAgentTimeoutStore,
	setupAgent,
	type AgentTimeoutStore,
	type UseAgent,
} from './useAgent.ts';
import { useEvents } from './useEvents.ts';

export type SessionEvent = (typeof SESSION_EVENT)[keyof typeof SESSION_EVENT];

export interface SessionCallbacks {
	readonly connectionStateChanged: (state: ConnectionState) => void;
	readonly mediaDevicesError: (error: Error) => void;
	readonly encryptionError: (error: Error) => void;
}

export interface SessionTrackOptions {
	readonly enabled?: boolean;
	readonly publishOptions?: TrackPublishOptions;
}

export interface SessionTracks {
	readonly microphone?: SessionTrackOptions;
	readonly camera?: SessionTrackOptions;
	readonly screenShare?: SessionTrackOptions;
}

export interface SessionConnectOptions {
	/**
	 * Ends the start. A start whose signal aborted before the room began to connect rejects and
	 * connects nothing. After that, the abort disconnects the room.
	 */
	readonly signal?: AbortSignal;
	readonly tracks?: SessionTracks;
	readonly roomConnectOptions?: RoomConnectOptions;
}

export interface UseSessionKeyEncryptionOptions {
	readonly key: string | ArrayBuffer | BaseKeyProvider;
	readonly worker: Worker;
	readonly e2eeManager?: undefined;
}

export interface UseSessionManagerEncryptionOptions {
	readonly key?: undefined;
	readonly worker?: undefined;
	readonly e2eeManager: BaseE2EEManager;
}

export type UseSessionEncryptionOptions =
	| UseSessionKeyEncryptionOptions
	| UseSessionManagerEncryptionOptions;

export interface UseSessionCommonOptions {
	readonly agentConnectTimeoutMilliseconds?: number;
}

export interface UseSessionGivenRoomOptions {
	readonly room: Room;
	readonly encryption?: never;
}

export interface UseSessionCreatedRoomOptions {
	readonly room?: never;
	readonly encryption?: UseSessionEncryptionOptions;
}

export type UseSessionRoomOptions = UseSessionGivenRoomOptions | UseSessionCreatedRoomOptions;

export type UseSessionConfigurableOptions = UseSessionCommonOptions &
	UseSessionRoomOptions &
	TokenSourceFetchOptions;

export type UseSessionFixedOptions = UseSessionCommonOptions & UseSessionRoomOptions;

export type UseSessionOptions = UseSessionConfigurableOptions | UseSessionFixedOptions;

export interface SessionInternal {
	readonly emitter: TypedEmitter<SessionCallbacks>;
	readonly tokenSource: TokenSourceConfigurable | TokenSourceFixed;
	readonly agentTimeout: AgentTimeoutStore;
	readonly agent: UseAgent;
}

export interface UseSessionLocalTracks {
	readonly cameraTrack: ComputedRef<TrackReference | undefined>;
	readonly microphoneTrack: ComputedRef<TrackReference | undefined>;
	readonly screenShareTrack: ComputedRef<TrackReference | undefined>;
}

/** What a start needs of its token. */
interface StartToken {
	readonly serverUrl: string;
	readonly participantToken: string;
	readonly dispatchesAgent: boolean;
}

export interface UseSession {
	readonly room: Room;
	readonly connectionState: Readonly<Ref<ConnectionState>>;
	readonly isConnected: ComputedRef<boolean>;
	readonly local: UseSessionLocalTracks;
	readonly internal: SessionInternal;
	readonly waitUntilConnected: (signal?: AbortSignal) => Promise<void>;
	readonly waitUntilDisconnected: (signal?: AbortSignal) => Promise<void>;
	readonly prepareConnection: () => Promise<void>;
	readonly start: (options?: SessionConnectOptions) => Promise<void>;
	readonly end: () => Promise<void>;
	readonly setEncryptionEnabled: (enabled: boolean) => Promise<void>;
}

export const SESSION_EVENT = {
	CONNECTION_STATE_CHANGED: 'connectionStateChanged',
	MEDIA_DEVICES_ERROR: 'mediaDevicesError',
	ENCRYPTION_ERROR: 'encryptionError',
} as const;

const DEFAULT_TRACKS: SessionTracks = {
	microphone: { enabled: true, publishOptions: { preConnectBuffer: true } },
};

function roomEncryption(
	encryption: UseSessionEncryptionOptions,
	createKeyProvider: () => ExternalE2EEKeyProvider,
): E2EEOptions {
	if (encryption.e2eeManager !== undefined) {
		return { e2eeManager: encryption.e2eeManager };
	}

	const { key, worker } = encryption;

	return { keyProvider: isSharedKey(key) ? createKeyProvider() : key, worker };
}

function createRoom(
	encryption: UseSessionEncryptionOptions | undefined,
	createKeyProvider: () => ExternalE2EEKeyProvider,
): Room {
	if (encryption === undefined) {
		return new Room();
	}

	const room = new Room({ encryption: roomEncryption(encryption, createKeyProvider) });

	room.setE2EEEnabled(true).catch((error: unknown) => {
		log.error(error);
	});

	return room;
}

function enabledPublishOptions(
	track: SessionTrackOptions | undefined,
): TrackPublishOptions | undefined {
	if (track?.enabled !== true) {
		return undefined;
	}

	return track.publishOptions ?? {};
}

function publishTracks(participant: LocalParticipant, tracks: SessionTracks): Promise<unknown>[] {
	const microphone = enabledPublishOptions(tracks.microphone);
	const camera = enabledPublishOptions(tracks.camera);
	const screenShare = enabledPublishOptions(tracks.screenShare);
	const pending: Promise<unknown>[] = [];

	if (microphone !== undefined) {
		pending.push(participant.setMicrophoneEnabled(true, undefined, microphone));
	}

	if (camera !== undefined) {
		pending.push(participant.setCameraEnabled(true, undefined, camera));
	}

	if (screenShare !== undefined) {
		pending.push(participant.setScreenShareEnabled(true, undefined, screenShare));
	}

	return pending;
}

function fetchOptionsOf(options: UseSessionOptions): TokenSourceFetchOptions {
	const {
		room: _room,
		encryption: _encryption,
		agentConnectTimeoutMilliseconds: _agentConnectTimeoutMilliseconds,
		...fetchOptions
	} = options;

	return fetchOptions;
}

export function isUseSession(value: unknown): value is UseSession {
	return (
		typeof value === 'object' &&
		value !== null &&
		'room' in value &&
		'connectionState' in value &&
		'internal' in value
	);
}

function warnDisconnectFailed(error: unknown): void {
	log.warn('useSession: Room.disconnect failed', error);
}

function throwIfStartAborted(signal: AbortSignal | undefined): void {
	if (signal?.aborted === true) {
		throw new Error('useSession().start() - signal aborted');
	}
}

export function useSession(
	tokenSource: TokenSourceConfigurable,
	options?: MaybeRefOrGetter<UseSessionConfigurableOptions>,
): UseSession;
export function useSession(
	tokenSource: TokenSourceFixed,
	options?: MaybeRefOrGetter<UseSessionFixedOptions>,
): UseSession;
export function useSession(
	tokenSource: TokenSourceConfigurable | TokenSourceFixed,
	options: MaybeRefOrGetter<UseSessionOptions> = {},
): UseSession {
	const initialOptions = toValue(options);
	const roomContext = useMaybeRoomContext();
	const emitter = new TypedEmitter<SessionCallbacks>();

	let externalKeyProvider: ExternalE2EEKeyProvider | undefined;
	let wasEndCalled = false;
	let hasScopeEnded = false;
	/** How often the session ended: by `end`, or with its scope. A start reads it to know that it is over. */
	let endCount = 0;

	function createKeyProvider(): ExternalE2EEKeyProvider {
		externalKeyProvider = new ExternalE2EEKeyProvider();

		return externalKeyProvider;
	}

	const room =
		initialOptions.room ??
		roomContext?.value ??
		createRoom(initialOptions.encryption, createKeyProvider);

	const agentTimeout = createAgentTimeoutStore();

	const connectionState = shallowRef<ConnectionState>(room.state);
	const localPublications = shallowRef<TrackPublication[]>(
		room.localParticipant.getTrackPublications(),
	);

	const isConnected = computed<boolean>(() => {
		return (
			connectionState.value === ConnectionState.Connected ||
			connectionState.value === ConnectionState.Reconnecting ||
			connectionState.value === ConnectionState.SignalReconnecting
		);
	});

	const agent = setupAgent({
		room,
		connectionState,
		agentTimeout,
		agentConnectTimeoutMilliseconds: () => {
			return toValue(options).agentConnectTimeoutMilliseconds;
		},
	});

	function localTrack(source: Track.Source): ComputedRef<TrackReference | undefined> {
		return computed<TrackReference | undefined>(() => {
			if (!isConnected.value) {
				return undefined;
			}

			const publication = localPublications.value.find((candidate) => {
				return candidate.source === source;
			});

			if (publication === undefined) {
				return undefined;
			}

			return { participant: room.localParticipant, publication, source };
		});
	}

	function refreshLocalPublications(): void {
		localPublications.value = room.localParticipant.getTrackPublications();
	}

	function waitUntilConnectionState(state: ConnectionState, signal?: AbortSignal): Promise<void> {
		if (connectionState.value === state) {
			return Promise.resolve();
		}

		return waitForValue<ConnectionState>(
			(listener) => {
				emitter.on(SESSION_EVENT.CONNECTION_STATE_CHANGED, listener);

				return () => {
					emitter.off(SESSION_EVENT.CONNECTION_STATE_CHANGED, listener);
				};
			},
			(next) => {
				return next === state;
			},
			`useSession().waitUntilConnectionState(${state}) - signal aborted`,
			signal,
		).then(() => undefined);
	}

	function waitUntilConnected(signal?: AbortSignal): Promise<void> {
		return waitUntilConnectionState(ConnectionState.Connected, signal);
	}

	function waitUntilDisconnected(signal?: AbortSignal): Promise<void> {
		return waitUntilConnectionState(ConnectionState.Disconnected, signal);
	}

	function fetchToken(force?: boolean): Promise<TokenSourceResponseObject> {
		if (tokenSource instanceof TokenSourceConfigurable) {
			return tokenSource.fetch(fetchOptionsOf(toValue(options)), force);
		}

		return tokenSource.fetch();
	}

	function refreshToken(): void {
		fetchToken(true).catch((error: unknown) => {
			log.warn('useSession: token refresh failed', error);
		});
	}

	function disconnect(): void {
		room.disconnect().catch(warnDisconnectFailed);
	}

	function onDisconnected(): void {
		if (!wasEndCalled) {
			refreshToken();
		}
	}

	function setEncryptionEnabled(enabled: boolean): Promise<void> {
		return room.setE2EEEnabled(enabled);
	}

	async function fetchStartToken(startedAt: number, signal?: AbortSignal): Promise<StartToken> {
		try {
			const { serverUrl, participantToken } = await fetchToken();
			const payload = decodeTokenPayload(participantToken);

			// The signal can abort while the token is on its way. The room does not connect yet, so
			// the disconnect of the abort ends no connection, and the room must not connect after it.
			throwIfStartAborted(signal);

			// The same holds for a session that ended in the meantime.
			if (startedAt !== endCount) {
				throw new Error('useSession().start() - the session ended');
			}

			return {
				serverUrl,
				participantToken,
				dispatchesAgent: (payload.roomConfig?.agents?.length ?? 0) > 0,
			};
		} catch (error) {
			// The start has turned its tracks on, and they wait for the room to connect. Without a
			// token it does not. A disconnect ends their wait, and the room stops them. The start
			// rejects after the disconnect, so it does not end the tracks of a start that follows.
			// A room that connects for another start stays as it is. A session that ended has
			// disconnected the room already, and the tracks that wait now are of a start that follows.
			if (startedAt === endCount && room.state === ConnectionState.Disconnected) {
				await room.disconnect().catch(warnDisconnectFailed);
			}

			throw error;
		}
	}

	async function connect(
		startedAt: number,
		roomConnectOptions?: RoomConnectOptions,
		signal?: AbortSignal,
	): Promise<boolean> {
		const { serverUrl, participantToken, dispatchesAgent } = await fetchStartToken(
			startedAt,
			signal,
		);

		await room.connect(serverUrl, participantToken, roomConnectOptions);

		return dispatchesAgent;
	}

	/**
	 * Waits for the agent of a room that is connected. The agent of a room that disconnects does
	 * not connect any more, so the wait ends then too, and not only when the agent fails.
	 */
	async function waitUntilAgentConnected(signal?: AbortSignal): Promise<void> {
		const ended = new AbortController();

		function endWaits(): void {
			ended.abort();
		}

		const stopAbortListener =
			signal === undefined ? undefined : useEventListener(signal, 'abort', endWaits);

		if (signal?.aborted === true) {
			endWaits();
		}

		try {
			await Promise.race([
				agent.waitUntilConnected(ended.signal),
				waitUntilDisconnected(ended.signal).then(() => {
					throw new Error(
						'useSession().start() - the room disconnected before the agent connected',
					);
				}),
			]);
		} finally {
			stopAbortListener?.();
			// The wait that is still open ends here, and removes its listeners.
			endWaits();
		}
	}

	async function start(connectOptions: SessionConnectOptions = {}): Promise<void> {
		const { signal, tracks = DEFAULT_TRACKS, roomConnectOptions } = connectOptions;

		await waitUntilDisconnected(signal);
		// A room that is disconnected ends the wait also for a signal that aborted.
		throwIfStartAborted(signal);

		// The session follows its room no more, so it could not tell how the start goes.
		if (hasScopeEnded) {
			throw new Error('useSession().start() - the session ended');
		}

		wasEndCalled = false;

		const startedAt = endCount;
		const stopAbortListener =
			signal === undefined ? undefined : useEventListener(signal, 'abort', disconnect);

		// A start that failed before the room connected left its listener. Two listeners would
		// refresh the token twice.
		room.off(RoomEvent.Disconnected, onDisconnected);
		room.once(RoomEvent.Disconnected, onDisconnected);

		try {
			const [dispatchesAgent] = await Promise.all([
				connect(startedAt, roomConnectOptions, signal),
				...publishTracks(room.localParticipant, tracks),
			]);

			await waitUntilConnected(signal);

			if (dispatchesAgent) {
				await waitUntilAgentConnected(signal);
			}
		} finally {
			stopAbortListener?.();
		}
	}

	async function end(): Promise<void> {
		wasEndCalled = true;
		endCount += 1;
		refreshToken();
		await room.disconnect();
	}

	async function prepareConnection(): Promise<void> {
		const { serverUrl, participantToken } = await fetchToken();

		await room.prepareConnection(serverUrl, participantToken);
	}

	useEvents(room, RoomEvent.ConnectionStateChanged, (state) => {
		connectionState.value = state;
		emitter.emit(SESSION_EVENT.CONNECTION_STATE_CHANGED, state);
	});

	useEvents(room, RoomEvent.MediaDevicesError, (error) => {
		emitter.emit(SESSION_EVENT.MEDIA_DEVICES_ERROR, error);
	});

	useEvents(room, RoomEvent.EncryptionError, (error) => {
		emitter.emit(SESSION_EVENT.ENCRYPTION_ERROR, error);
	});

	useEvents(room.localParticipant, ParticipantEvent.LocalTrackPublished, refreshLocalPublications);

	useEvents(
		room.localParticipant,
		ParticipantEvent.LocalTrackUnpublished,
		refreshLocalPublications,
	);

	watch(
		() => {
			return toValue(options).encryption?.key;
		},
		(key) => {
			if (externalKeyProvider !== undefined && isSharedKey(key)) {
				externalKeyProvider.setKey(key).catch((error: unknown) => {
					log.error(error);
				});
			}
		},
		{ immediate: true },
	);

	if (isBrowser()) {
		prepareConnection().catch((error: unknown) => {
			log.warn('useSession: Room.prepareConnection failed', error);
		});
	}

	if (getCurrentScope() !== undefined) {
		onScopeDispose(() => {
			endCount += 1;
			hasScopeEnded = true;
			disconnect();

			// The listeners of the room went with the scope. A start that still waits hears of the
			// disconnect here, so it ends.
			connectionState.value = ConnectionState.Disconnected;
			emitter.emit(SESSION_EVENT.CONNECTION_STATE_CHANGED, ConnectionState.Disconnected);
		});
	}

	const local: UseSessionLocalTracks = {
		cameraTrack: localTrack(Track.Source.Camera),
		microphoneTrack: localTrack(Track.Source.Microphone),
		screenShareTrack: localTrack(Track.Source.ScreenShare),
	};

	const internal: SessionInternal = {
		emitter,
		tokenSource,
		agentTimeout,
		agent,
	};

	const session: UseSession = {
		room,
		connectionState: readonly(connectionState),
		isConnected,
		local,
		internal,
		waitUntilConnected,
		waitUntilDisconnected,
		prepareConnection,
		start,
		end,
		setEncryptionEnabled,
	};

	return session;
}
