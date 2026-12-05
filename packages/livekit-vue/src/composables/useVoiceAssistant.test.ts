import { ParticipantAgentAttributes, type TrackReference } from '@livekit/components-core';
import { ConnectionState, ParticipantKind, Track, type RemoteParticipant } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';

import { useVoiceAssistant } from './useVoiceAssistant.ts';

const roomMock = await vi.hoisted(async () => {
	const { shallowRef } = await import('vue');

	return {
		participants: shallowRef<RemoteParticipant[]>([]),
		connectionState: shallowRef<string>('connected'),
		tracks: new Map<string, TrackReference[]>(),
	};
});

vi.mock('./useRemoteParticipants.ts', () => ({
	useRemoteParticipants: () => ({ participants: roomMock.participants }),
}));

vi.mock('./useConnectionState.ts', () => ({
	useConnectionState: () => ({ connectionState: roomMock.connectionState }),
}));

vi.mock('./useParticipantTracks.ts', async () => {
	const { computed } = await import('vue');

	return {
		useParticipantTracks: (props: { participant?: RemoteParticipant }) => ({
			trackReferences: computed(() => {
				const identity = props.participant?.identity;

				return identity === undefined ? [] : (roomMock.tracks.get(identity) ?? []);
			}),
		}),
	};
});

vi.mock('./useParticipantAttributes.ts', async () => {
	const { computed } = await import('vue');

	return {
		useParticipantAttributes: (props: { participant?: RemoteParticipant }) => ({
			attributes: computed(() => props.participant?.attributes),
		}),
	};
});

vi.mock('./useTrackTranscription.ts', async () => {
	const { ref } = await import('vue');

	return { useTrackTranscription: () => ({ segments: ref([]) }) };
});

function participant(
	identity: string,
	attributes: Record<string, string> = {},
	kind: ParticipantKind = ParticipantKind.AGENT,
): RemoteParticipant {
	return { identity, attributes, kind } as unknown as RemoteParticipant;
}

function track(owner: RemoteParticipant, source: Track.Source): TrackReference {
	return { participant: owner, source, publication: {} } as unknown as TrackReference;
}

function mount(): ReturnType<typeof useVoiceAssistant> {
	const result = effectScope().run(() => useVoiceAssistant());

	if (result === undefined) {
		throw new Error('scope did not run');
	}

	return result;
}

beforeEach(() => {
	roomMock.participants.value = [];
	roomMock.connectionState.value = ConnectionState.Connected;
	roomMock.tracks.clear();
});

describe('useVoiceAssistant', () => {
	it('finds the agent and falls back to its worker’s tracks', () => {
		const agent = participant('agent', { [ParticipantAgentAttributes.AgentState]: 'listening' });
		const worker = participant('avatar', { [ParticipantAgentAttributes.PublishOnBehalf]: 'agent' });
		const user = participant('user', {}, ParticipantKind.STANDARD);
		const agentAudio = track(agent, Track.Source.Microphone);
		const workerVideo = track(worker, Track.Source.Camera);
		roomMock.tracks.set('agent', [agentAudio]);
		roomMock.tracks.set('avatar', [workerVideo, track(worker, Track.Source.Microphone)]);
		roomMock.participants.value = [user, worker, agent];

		const assistant = mount();

		expect(assistant.agent.value).toBe(agent);
		expect(assistant.audioTrack.value).toBe(agentAudio);
		expect(assistant.videoTrack.value).toBe(workerVideo);
		expect(assistant.state.value).toBe('listening');
		expect(assistant.agentAttributes.value).toBe(agent.attributes);
	});

	it('is connecting until an agent reports a known state', () => {
		const assistant = mount();

		expect(assistant.state.value).toBe('connecting');

		roomMock.participants.value = [
			participant('agent', { [ParticipantAgentAttributes.AgentState]: 'dancing' }),
		];

		expect(assistant.state.value).toBe('connecting');

		roomMock.participants.value = [
			participant('agent', { [ParticipantAgentAttributes.AgentState]: 'speaking' }),
		];

		expect(assistant.state.value).toBe('speaking');
	});

	it('follows the room connection state first', () => {
		roomMock.participants.value = [
			participant('agent', { [ParticipantAgentAttributes.AgentState]: 'thinking' }),
		];

		const assistant = mount();

		roomMock.connectionState.value = ConnectionState.Connecting;
		expect(assistant.state.value).toBe('connecting');

		roomMock.connectionState.value = ConnectionState.Disconnected;
		expect(assistant.state.value).toBe('disconnected');
	});
});
