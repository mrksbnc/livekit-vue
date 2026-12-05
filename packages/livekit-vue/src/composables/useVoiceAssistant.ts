import {
	ParticipantAgentAttributes,
	type ReceivedTranscriptionSegment,
	type TrackReference,
} from '@livekit/components-core';
import {
	ConnectionState,
	ParticipantKind,
	Track,
	type RemoteParticipant,
	type Room,
} from 'livekit-client';
import { computed, type ComputedRef, type Ref, type ShallowRef } from 'vue';

import type { AgentSdkState, AgentState } from '#/types/agent.types.ts';

import { useConnectionState } from './useConnectionState.ts';
import { useParticipantAttributes } from './useParticipantAttributes.ts';
import { useParticipantTracks } from './useParticipantTracks.ts';
import { useRemoteParticipants } from './useRemoteParticipants.ts';
import { useTrackTranscription } from './useTrackTranscription.ts';

export interface UseVoiceAssistantProps {
	readonly room?: Room;
}

export interface UseVoiceAssistant {
	readonly agent: ComputedRef<RemoteParticipant | undefined>;
	readonly state: ComputedRef<AgentState>;
	readonly audioTrack: ComputedRef<TrackReference | undefined>;
	readonly videoTrack: ComputedRef<TrackReference | undefined>;
	readonly agentTranscriptions: Ref<ReceivedTranscriptionSegment[]>;
	readonly agentAttributes: Ref<Readonly<Record<string, string>> | undefined>;
}

const AGENT_SDK_STATES: ReadonlySet<string> = new Set<AgentSdkState>([
	'initializing',
	'idle',
	'listening',
	'thinking',
	'speaking',
]);

const AGENT_SOURCES: Track.Source[] = [Track.Source.Microphone, Track.Source.Camera];

function isAgentSdkState(value: string): value is AgentSdkState {
	return AGENT_SDK_STATES.has(value);
}

function isAgent(participant: RemoteParticipant): boolean {
	return participant.kind === ParticipantKind.AGENT;
}

function findTrack(
	tracks: ShallowRef<TrackReference[]>,
	fallback: ShallowRef<TrackReference[]>,
	source: Track.Source,
): TrackReference | undefined {
	return (
		tracks.value.find((track) => track.source === source) ??
		fallback.value.find((track) => track.source === source)
	);
}

export function useVoiceAssistant(props: UseVoiceAssistantProps = {}): UseVoiceAssistant {
	const { participants } = useRemoteParticipants({ room: props.room });
	const { connectionState } = useConnectionState({ room: props.room });

	const agent = computed<RemoteParticipant | undefined>(() => {
		return participants.value.find((participant) => {
			return (
				isAgent(participant) &&
				!(ParticipantAgentAttributes.PublishOnBehalf in participant.attributes)
			);
		});
	});

	const worker = computed<RemoteParticipant | undefined>(() => {
		return participants.value.find((participant) => {
			return (
				isAgent(participant) &&
				participant.attributes[ParticipantAgentAttributes.PublishOnBehalf] === agent.value?.identity
			);
		});
	});

	const { trackReferences: agentTracks } = useParticipantTracks({
		sources: AGENT_SOURCES,
		get participant() {
			return agent.value;
		},
	});

	const { trackReferences: workerTracks } = useParticipantTracks({
		sources: AGENT_SOURCES,
		get participant() {
			return worker.value;
		},
	});

	const audioTrack = computed<TrackReference | undefined>(() => {
		return findTrack(agentTracks, workerTracks, Track.Source.Microphone);
	});

	const videoTrack = computed<TrackReference | undefined>(() => {
		return findTrack(agentTracks, workerTracks, Track.Source.Camera);
	});

	const { segments: agentTranscriptions } = useTrackTranscription({
		get trackRef() {
			return audioTrack.value;
		},
	});

	const { attributes } = useParticipantAttributes({
		get participant() {
			return agent.value;
		},
	});

	const state = computed<AgentState>(() => {
		if (connectionState.value === ConnectionState.Disconnected) {
			return 'disconnected';
		}

		const value = attributes.value?.[ParticipantAgentAttributes.AgentState];

		if (
			connectionState.value === ConnectionState.Connecting ||
			agent.value === undefined ||
			value === undefined ||
			!isAgentSdkState(value)
		) {
			return 'connecting';
		}

		return value;
	});

	const voiceAssistant: UseVoiceAssistant = {
		agent,
		state,
		audioTrack,
		videoTrack,
		agentTranscriptions,
		agentAttributes: attributes,
	};

	return voiceAssistant;
}
