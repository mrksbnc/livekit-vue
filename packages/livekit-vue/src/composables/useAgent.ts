import {
	ParticipantAgentAttributes,
	participantAttributesObserver,
	participantInfoObserver,
	participantTracksObservable,
	type TrackReference,
} from '@livekit/components-core';
import {
	ConnectionState,
	ParticipantEvent,
	ParticipantKind,
	RoomEvent,
	Track,
	type LocalTrackPublication,
	type Participant,
	type RemoteParticipant,
	type Room,
	type TrackPublication,
} from 'livekit-client';
import {
	computed,
	getCurrentScope,
	onScopeDispose,
	readonly,
	ref,
	shallowRef,
	watch,
	type ComputedRef,
	type Ref,
} from 'vue';

import { useEnsureSession } from '#/context/session.context.ts';
import { TypedEmitter, useObservableState, waitForValue } from '#/internal/index.ts';
import type { AgentSdkState, AgentState } from '#/types/index.ts';

import { useEvents } from './useEvents.ts';
import { useRemoteParticipants } from './useRemoteParticipants.ts';
import type { UseSession } from './useSession.ts';

export type AgentEvent = (typeof AGENT_EVENT)[keyof typeof AGENT_EVENT];

export interface AgentCallbacks {
	readonly cameraChanged: (track: TrackReference | undefined) => void;
	readonly microphoneChanged: (track: TrackReference | undefined) => void;
	readonly stateChanged: (state: AgentState) => void;
}

export interface AgentStateFlags {
	readonly isConnected: boolean;
	readonly canListen: boolean;
	readonly isFinished: boolean;
	readonly isPending: boolean;
}

export interface AgentTimeoutStore {
	readonly failureReason: Readonly<Ref<string | null>>;
	readonly start: (timeoutMilliseconds?: number) => void;
	readonly clear: () => void;
	readonly clearFailureReason: () => void;
	readonly updateState: (state: AgentState) => void;
	readonly updateParticipantExists: (exists: boolean) => void;
}

export interface UseAgentInternal {
	readonly emitter: TypedEmitter<AgentCallbacks>;
	readonly agentParticipant: ComputedRef<RemoteParticipant | null>;
	readonly workerParticipant: ComputedRef<RemoteParticipant | null>;
}

export interface UseAgent {
	readonly state: ComputedRef<AgentState>;
	readonly failureReasons: ComputedRef<string[] | null>;
	readonly identity: ComputedRef<string | undefined>;
	readonly name: ComputedRef<string | undefined>;
	readonly metadata: ComputedRef<string | undefined>;
	readonly attributes: ComputedRef<Readonly<Record<string, string>>>;
	readonly isConnected: ComputedRef<boolean>;
	readonly canListen: ComputedRef<boolean>;
	readonly isFinished: ComputedRef<boolean>;
	readonly isPending: ComputedRef<boolean>;
	readonly cameraTrack: ComputedRef<TrackReference | undefined>;
	readonly microphoneTrack: ComputedRef<TrackReference | undefined>;
	readonly internal: UseAgentInternal;
	readonly waitUntilConnected: (signal?: AbortSignal) => Promise<void>;
	readonly waitUntilCouldBeListening: (signal?: AbortSignal) => Promise<void>;
	readonly waitUntilFinished: (signal?: AbortSignal) => Promise<void>;
	readonly waitUntilCamera: (signal?: AbortSignal) => Promise<TrackReference>;
	readonly waitUntilMicrophone: (signal?: AbortSignal) => Promise<TrackReference>;
}

export interface AgentSessionStub {
	readonly room: Room;
	readonly connectionState: Readonly<Ref<ConnectionState>>;
	readonly agentTimeout: AgentTimeoutStore;
	readonly agentConnectTimeoutMilliseconds: () => number | undefined;
}

type AgentTrackEvent = typeof AGENT_EVENT.CAMERA_CHANGED | typeof AGENT_EVENT.MICROPHONE_CHANGED;

export const AGENT_EVENT = {
	CAMERA_CHANGED: 'cameraChanged',
	MICROPHONE_CHANGED: 'microphoneChanged',
	STATE_CHANGED: 'stateChanged',
} as const;

export const DEFAULT_AGENT_CONNECT_TIMEOUT_MILLISECONDS = 20_000;

const AGENT_SOURCES = { sources: [Track.Source.Camera, Track.Source.Microphone] };

const NOT_JOINED_STATES: ReadonlySet<AgentState> = new Set<AgentState>([
	'disconnected',
	'connecting',
	'failed',
]);

function isAgentSdkState(value: string): value is AgentSdkState {
	return (
		value === 'initializing' ||
		value === 'idle' ||
		value === 'listening' ||
		value === 'thinking' ||
		value === 'speaking'
	);
}

function isTrackReference(track: TrackReference | undefined): track is TrackReference {
	return track !== undefined;
}

function isAgent(participant: Participant): boolean {
	return (
		participant.kind === ParticipantKind.AGENT &&
		!(ParticipantAgentAttributes.PublishOnBehalf in participant.attributes)
	);
}

function isWorkerOf(participant: Participant, agent: Participant): boolean {
	return (
		participant.kind === ParticipantKind.AGENT &&
		participant.attributes[ParticipantAgentAttributes.PublishOnBehalf] === agent.identity
	);
}

function findTrack(
	tracks: readonly TrackReference[],
	source: Track.Source,
): TrackReference | undefined {
	return tracks.find((track) => {
		return track.source === source;
	});
}

function localMicrophoneOf(room: Room): LocalTrackPublication | null {
	return room.localParticipant.getTrackPublication(Track.Source.Microphone) ?? null;
}

export function agentStateFlags(state: AgentState): AgentStateFlags {
	const isConnected = state === 'listening' || state === 'thinking' || state === 'speaking';

	const flags: AgentStateFlags = {
		isConnected,
		canListen: isConnected || state === 'pre-connect-buffering',
		isFinished: state === 'disconnected' || state === 'failed',
		isPending: state === 'connecting' || state === 'initializing' || state === 'idle',
	};

	return flags;
}

export function createAgentTimeoutStore(): AgentTimeoutStore {
	const failureReason = ref<string | null>(null);

	let timeoutId: ReturnType<typeof setTimeout> | null = null;
	let agentState: AgentState = 'connecting';
	let participantExists = false;

	function clear(): void {
		if (timeoutId !== null) {
			clearTimeout(timeoutId);
			timeoutId = null;
		}

		failureReason.value = null;
		agentState = 'connecting';
		participantExists = false;
	}

	function onTimeout(): void {
		timeoutId = null;

		if (!participantExists) {
			failureReason.value = 'Agent did not join the room.';
		} else if (!agentStateFlags(agentState).isConnected) {
			failureReason.value = 'Agent joined the room but did not complete initializing.';
		}
	}

	function start(timeoutMilliseconds = DEFAULT_AGENT_CONNECT_TIMEOUT_MILLISECONDS): void {
		clear();
		timeoutId = setTimeout(onTimeout, timeoutMilliseconds);
	}

	function clearFailureReason(): void {
		failureReason.value = null;
	}

	function updateState(state: AgentState): void {
		agentState = state;
	}

	function updateParticipantExists(exists: boolean): void {
		participantExists = exists;
	}

	if (getCurrentScope() !== undefined) {
		onScopeDispose(clear);
	}

	const store: AgentTimeoutStore = {
		failureReason: readonly(failureReason),
		start,
		clear,
		clearFailureReason,
		updateState,
		updateParticipantExists,
	};

	return store;
}

export function setupAgent(session: AgentSessionStub): UseAgent {
	const { room, connectionState, agentTimeout } = session;
	const emitter = new TypedEmitter<AgentCallbacks>();

	let lastAgentIdentity: string | undefined;

	const { participants } = useRemoteParticipants({ room });

	const disconnectedFailureReason = ref<string | null>(null);
	const localMicrophone = shallowRef<LocalTrackPublication | null>(localMicrophoneOf(room));

	const agentParticipant = computed<RemoteParticipant | null>(() => {
		return participants.value.find(isAgent) ?? null;
	});

	const workerParticipant = computed<RemoteParticipant | null>(() => {
		const agent = agentParticipant.value;

		if (agent === null) {
			return null;
		}

		return (
			participants.value.find((participant) => {
				return isWorkerOf(participant, agent);
			}) ?? null
		);
	});

	const attributeState = useObservableState(() => {
		return agentParticipant.value === null
			? undefined
			: participantAttributesObserver(agentParticipant.value);
	}, undefined);

	const info = useObservableState(() => {
		return agentParticipant.value === null
			? undefined
			: participantInfoObserver(agentParticipant.value);
	}, undefined);

	const agentTracks = useObservableState<TrackReference[]>(() => {
		return agentParticipant.value === null
			? undefined
			: participantTracksObservable(agentParticipant.value, AGENT_SOURCES);
	}, []);

	const workerTracks = useObservableState<TrackReference[]>(() => {
		return workerParticipant.value === null
			? undefined
			: participantTracksObservable(workerParticipant.value, AGENT_SOURCES);
	}, []);

	const attributes = computed<Readonly<Record<string, string>>>(() => {
		return attributeState.value?.attributes ?? agentParticipant.value?.attributes ?? {};
	});

	const anyCameraTrack = computed<TrackReference | undefined>(() => {
		return (
			findTrack(agentTracks.value, Track.Source.Camera) ??
			findTrack(workerTracks.value, Track.Source.Camera)
		);
	});

	const anyMicrophoneTrack = computed<TrackReference | undefined>(() => {
		return (
			findTrack(agentTracks.value, Track.Source.Microphone) ??
			findTrack(workerTracks.value, Track.Source.Microphone)
		);
	});

	const reasons = computed<string[]>(() => {
		return [agentTimeout.failureReason.value, disconnectedFailureReason.value].filter(
			(reason): reason is string => {
				return reason !== null;
			},
		);
	});

	const state = computed<AgentState>(() => {
		if (reasons.value.length > 0) {
			return 'failed';
		}

		const reported = attributes.value[ParticipantAgentAttributes.AgentState];

		if (agentParticipant.value !== null && reported !== undefined && isAgentSdkState(reported)) {
			return reported;
		}

		if (localMicrophone.value !== null) {
			return 'pre-connect-buffering';
		}

		return connectionState.value === ConnectionState.Disconnected ? 'disconnected' : 'connecting';
	});

	const flags = computed<AgentStateFlags>(() => {
		return agentStateFlags(state.value);
	});

	const hasJoined = computed<boolean>(() => {
		return !NOT_JOINED_STATES.has(state.value);
	});

	const failureReasons = computed<string[] | null>(() => {
		return state.value === 'failed' ? reasons.value : null;
	});

	const identity = computed<string | undefined>(() => {
		return hasJoined.value ? info.value?.identity : undefined;
	});

	const name = computed<string | undefined>(() => {
		return hasJoined.value ? info.value?.name : undefined;
	});

	const metadata = computed<string | undefined>(() => {
		return hasJoined.value ? info.value?.metadata : undefined;
	});

	const isConnected = computed<boolean>(() => {
		return flags.value.isConnected;
	});

	const canListen = computed<boolean>(() => {
		return flags.value.canListen;
	});

	const isFinished = computed<boolean>(() => {
		return flags.value.isFinished;
	});

	const isPending = computed<boolean>(() => {
		return flags.value.isPending;
	});

	const cameraTrack = computed<TrackReference | undefined>(() => {
		return hasJoined.value ? anyCameraTrack.value : undefined;
	});

	const microphoneTrack = computed<TrackReference | undefined>(() => {
		return hasJoined.value ? anyMicrophoneTrack.value : undefined;
	});

	function failure(method: string): Error {
		return new Error(`useAgent().${method} - ${reasons.value.join(' ')}`);
	}

	function untilState(
		accept: (flags: AgentStateFlags) => boolean,
		method: string,
		signal?: AbortSignal,
		rejectWhenFailed = false,
	): Promise<void> {
		if (accept(flags.value)) {
			return Promise.resolve();
		}

		// An agent that failed already reports no new state for it, so a wait that starts now
		// would never end.
		if (rejectWhenFailed && state.value === 'failed') {
			return Promise.reject(failure(method));
		}

		return waitForValue<AgentState>(
			(listener) => {
				emitter.on(AGENT_EVENT.STATE_CHANGED, listener);

				return () => {
					emitter.off(AGENT_EVENT.STATE_CHANGED, listener);
				};
			},
			(next) => {
				return accept(agentStateFlags(next)) || (rejectWhenFailed && next === 'failed');
			},
			`useAgent().${method} - signal aborted`,
			signal,
		).then((next) => {
			// A failed agent does not connect any more, so the wait would never end.
			if (!accept(agentStateFlags(next))) {
				throw failure(method);
			}
		});
	}

	function untilTrack(
		event: AgentTrackEvent,
		current: TrackReference | undefined,
		method: string,
		signal?: AbortSignal,
	): Promise<TrackReference> {
		if (current !== undefined) {
			return Promise.resolve(current);
		}

		return waitForValue<TrackReference | undefined, TrackReference>(
			(listener) => {
				emitter.on(event, listener);

				return () => {
					emitter.off(event, listener);
				};
			},
			isTrackReference,
			`useAgent().${method} - signal aborted`,
			signal,
		);
	}

	function waitUntilConnected(signal?: AbortSignal): Promise<void> {
		return untilState(
			(next) => {
				return next.isConnected;
			},
			'waitUntilConnected',
			signal,
			true,
		);
	}

	function waitUntilCouldBeListening(signal?: AbortSignal): Promise<void> {
		return untilState(
			(next) => {
				return next.canListen;
			},
			'waitUntilCouldBeListening',
			signal,
			true,
		);
	}

	function waitUntilFinished(signal?: AbortSignal): Promise<void> {
		return untilState(
			(next) => {
				return next.isFinished;
			},
			'waitUntilFinished',
			signal,
		);
	}

	function waitUntilCamera(signal?: AbortSignal): Promise<TrackReference> {
		return untilTrack(AGENT_EVENT.CAMERA_CHANGED, anyCameraTrack.value, 'waitUntilCamera', signal);
	}

	function waitUntilMicrophone(signal?: AbortSignal): Promise<TrackReference> {
		return untilTrack(
			AGENT_EVENT.MICROPHONE_CHANGED,
			anyMicrophoneTrack.value,
			'waitUntilMicrophone',
			signal,
		);
	}

	useEvents(room, RoomEvent.ParticipantDisconnected, (participant) => {
		if (lastAgentIdentity !== undefined && participant.identity === lastAgentIdentity) {
			disconnectedFailureReason.value = 'Agent left the room unexpectedly.';
		}
	});

	useEvents(room.localParticipant, ParticipantEvent.LocalTrackPublished, () => {
		localMicrophone.value = localMicrophoneOf(room);
	});

	useEvents(
		room.localParticipant,
		ParticipantEvent.LocalTrackUnpublished,
		(publication: TrackPublication) => {
			if (publication.source === Track.Source.Microphone) {
				localMicrophone.value = null;
			}
		},
	);

	watch(anyCameraTrack, (track) => {
		emitter.emit(AGENT_EVENT.CAMERA_CHANGED, track);
	});

	watch(anyMicrophoneTrack, (track) => {
		emitter.emit(AGENT_EVENT.MICROPHONE_CHANGED, track);
	});

	watch(agentParticipant, (participant) => {
		if (participant !== null) {
			agentTimeout.clearFailureReason();
			// An agent is in the room again: the one that left, or another one in its place.
			disconnectedFailureReason.value = null;
		}
	});

	watch(
		agentParticipant,
		(participant) => {
			if (participant !== null) {
				lastAgentIdentity = participant.identity;
			}
		},
		{ immediate: true },
	);

	watch(connectionState, (next) => {
		if (next !== ConnectionState.Disconnected) {
			return;
		}

		disconnectedFailureReason.value = null;
		lastAgentIdentity = undefined;
	});

	watch(
		state,
		(next) => {
			emitter.emit(AGENT_EVENT.STATE_CHANGED, next);
			agentTimeout.updateState(next);
		},
		{ immediate: true },
	);

	watch(
		agentParticipant,
		(participant) => {
			agentTimeout.updateParticipantExists(participant !== null);
		},
		{ immediate: true },
	);

	watch(
		() => {
			return connectionState.value === ConnectionState.Disconnected;
		},
		(disconnected, _previous, onCleanup) => {
			if (disconnected) {
				return;
			}

			agentTimeout.start(session.agentConnectTimeoutMilliseconds());
			agentTimeout.updateState(state.value);
			agentTimeout.updateParticipantExists(agentParticipant.value !== null);

			onCleanup(() => {
				agentTimeout.clear();
			});
		},
		{ immediate: true },
	);

	const internal: UseAgentInternal = {
		emitter,
		agentParticipant,
		workerParticipant,
	};

	const agent: UseAgent = {
		state,
		failureReasons,
		identity,
		name,
		metadata,
		attributes,
		isConnected,
		canListen,
		isFinished,
		isPending,
		cameraTrack,
		microphoneTrack,
		internal,
		waitUntilConnected,
		waitUntilCouldBeListening,
		waitUntilFinished,
		waitUntilCamera,
		waitUntilMicrophone,
	};

	return agent;
}

export function useAgent(session?: UseSession): UseAgent {
	return useEnsureSession(session).value.internal.agent;
}
