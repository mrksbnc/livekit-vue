import * as componentsCore from '@livekit/components-core';
import { ParticipantAgentAttributes, type TrackReference } from '@livekit/components-core';
import {
	ConnectionState,
	ParticipantEvent,
	ParticipantKind,
	Room,
	RoomEvent,
	Track,
	LocalTrackPublication,
	type RemoteParticipant,
} from 'livekit-client';
import { BehaviorSubject, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, ref, shallowRef } from 'vue';

import { createAgentTimeoutStore, setupAgent, type UseAgent } from '#/composables/useAgent.ts';
import { useRemoteParticipants } from '#/composables/useRemoteParticipants.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return {
		...actual,
		participantAttributesObserver: vi.fn(),
		participantInfoObserver: vi.fn(),
		participantTracksObservable: vi.fn(),
	};
});

vi.mock('#/composables/useRemoteParticipants.ts', () => ({ useRemoteParticipants: vi.fn() }));

interface AttributesEvent {
	readonly changed: Readonly<Record<string, string>>;
	readonly attributes: Readonly<Record<string, string>>;
}

function agentParticipant(
	identity: string,
	attributes: Record<string, string> = {},
): RemoteParticipant {
	return {
		identity,
		name: `${identity} name`,
		metadata: `${identity} metadata`,
		kind: ParticipantKind.AGENT,
		attributes,
	} as unknown as RemoteParticipant;
}

function trackOf(participant: RemoteParticipant, source: Track.Source): TrackReference {
	return { participant, source, publication: {} } as unknown as TrackReference;
}

describe('setupAgent', () => {
	const agent = agentParticipant('agent');
	const worker = agentParticipant('worker', {
		[ParticipantAgentAttributes.PublishOnBehalf]: 'agent',
	});
	const participants = shallowRef<RemoteParticipant[]>([]);
	const connectionState = ref(ConnectionState.Connected);
	let room: Room;
	let attributes: Subject<AttributesEvent>;
	let tracks: Map<string, Subject<TrackReference[]>>;

	function setAgentState(state: string): void {
		attributes.next({
			changed: { [ParticipantAgentAttributes.AgentState]: state },
			attributes: { [ParticipantAgentAttributes.AgentState]: state },
		});
	}

	function startAgent(timeout = 1000): UseAgent {
		return runInScope(() =>
			setupAgent({
				room,
				connectionState,
				agentTimeout: createAgentTimeoutStore(),
				agentConnectTimeoutMilliseconds: () => timeout,
			}),
		).result;
	}

	beforeEach(() => {
		room = new Room();
		participants.value = [];
		connectionState.value = ConnectionState.Connected;
		attributes = new Subject();
		tracks = new Map();
		vi.mocked(useRemoteParticipants).mockReturnValue({ participants });
		vi.mocked(componentsCore.participantAttributesObserver).mockReturnValue(attributes as never);
		vi.mocked(componentsCore.participantInfoObserver).mockImplementation(
			(participant) =>
				new BehaviorSubject({
					identity: participant?.identity,
					name: participant?.name,
					metadata: participant?.metadata,
				}) as never,
		);
		vi.mocked(componentsCore.participantTracksObservable).mockImplementation((participant) => {
			const subject = new Subject<TrackReference[]>();

			tracks.set(participant.identity, subject);

			return subject;
		});
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('connects when the agent reports a listening state', async () => {
		const agentState = startAgent();

		expect(agentState.state.value).toBe('connecting');
		expect(agentState.identity.value).toBeUndefined();

		participants.value = [agent];
		await nextTick();
		setAgentState('listening');

		expect(agentState.state.value).toBe('listening');
		expect(agentState.isConnected.value).toBe(true);
		expect(agentState.canListen.value).toBe(true);
		expect(agentState.isPending.value).toBe(false);
		expect(agentState.attributes.value).toEqual({
			[ParticipantAgentAttributes.AgentState]: 'listening',
		});
		expect(agentState.identity.value).toBe('agent');
		expect(agentState.name.value).toBe('agent name');
		expect(agentState.metadata.value).toBe('agent metadata');
		await expect(agentState.waitUntilConnected()).resolves.toBeUndefined();
	});

	it('ignores a state the agent SDK does not define', async () => {
		const agentState = startAgent();

		participants.value = [agent];
		await nextTick();
		setAgentState('dancing');

		expect(agentState.state.value).toBe('connecting');
	});

	it('waits until the agent can listen', async () => {
		const agentState = startAgent();
		const listening = agentState.waitUntilCouldBeListening();

		participants.value = [agent];
		await nextTick();
		setAgentState('thinking');
		await nextTick();

		await expect(listening).resolves.toBeUndefined();
	});

	it('rejects a wait when its signal aborts', async () => {
		const agentState = startAgent();
		const controller = new AbortController();
		const connected = agentState.waitUntilConnected(controller.signal);
		const camera = agentState.waitUntilCamera(controller.signal);

		controller.abort();

		await expect(connected).rejects.toThrow('useAgent().waitUntilConnected - signal aborted');
		await expect(camera).rejects.toThrow('useAgent().waitUntilCamera - signal aborted');
	});

	it('buffers the microphone before the agent joins', async () => {
		const microphone: unknown = Object.create(LocalTrackPublication.prototype);

		vi.spyOn(room.localParticipant, 'getTrackPublication').mockReturnValue(
			microphone as LocalTrackPublication,
		);

		const agentState = startAgent();

		expect(agentState.state.value).toBe('pre-connect-buffering');
		expect(agentState.canListen.value).toBe(true);

		room.localParticipant.emit(ParticipantEvent.LocalTrackUnpublished, {
			source: Track.Source.Microphone,
		} as never);
		await nextTick();

		expect(agentState.state.value).toBe('connecting');

		room.localParticipant.emit(ParticipantEvent.LocalTrackPublished, {} as never);
		await nextTick();

		expect(agentState.state.value).toBe('pre-connect-buffering');
	});

	it('takes the camera of the agent and the microphone of its worker', async () => {
		const agentState = startAgent();
		const microphone = agentState.waitUntilMicrophone();

		participants.value = [agent, worker];
		await nextTick();
		setAgentState('speaking');

		const camera = trackOf(agent, Track.Source.Camera);
		const workerMicrophone = trackOf(worker, Track.Source.Microphone);

		tracks.get('agent')?.next([camera]);
		tracks.get('worker')?.next([workerMicrophone]);
		await nextTick();

		expect(agentState.internal.workerParticipant.value).toBe(worker);
		expect(agentState.cameraTrack.value).toBe(camera);
		expect(agentState.microphoneTrack.value).toBe(workerMicrophone);
		await expect(microphone).resolves.toBe(workerMicrophone);
		await expect(agentState.waitUntilCamera()).resolves.toBe(camera);
	});

	it('fails when the agent leaves, and recovers when the room disconnects', async () => {
		const agentState = startAgent();

		participants.value = [agent];
		await nextTick();
		setAgentState('listening');

		participants.value = [];
		room.emit(RoomEvent.ParticipantDisconnected, agent);
		await nextTick();

		expect(agentState.state.value).toBe('failed');
		expect(agentState.failureReasons.value).toEqual(['Agent left the room unexpectedly.']);
		expect(agentState.isFinished.value).toBe(true);

		connectionState.value = ConnectionState.Disconnected;
		await nextTick();

		expect(agentState.state.value).toBe('disconnected');
		expect(agentState.failureReasons.value).toBeNull();
	});

	it.each([
		['the agent joins again', 'agent'],
		['another agent joins in its place', 'second-agent'],
	])('recovers from an agent that left when %s', async (_case, identity) => {
		const agentState = startAgent();
		participants.value = [agent];
		await nextTick();
		setAgentState('listening');
		participants.value = [];
		room.emit(RoomEvent.ParticipantDisconnected, agent);
		await nextTick();
		expect(agentState.state.value).toBe('failed');

		participants.value = [agentParticipant(identity)];
		await nextTick();

		expect(agentState.failureReasons.value).toBeNull();
		expect(agentState.isFinished.value).toBe(false);

		setAgentState('listening');
		await nextTick();

		expect(agentState.state.value).toBe('listening');
	});

	it('fails again when the agent that joined in its place leaves too', async () => {
		const agentState = startAgent();
		const second = agentParticipant('second-agent');
		participants.value = [agent];
		await nextTick();
		participants.value = [];
		room.emit(RoomEvent.ParticipantDisconnected, agent);
		await nextTick();
		participants.value = [second];
		await nextTick();

		participants.value = [];
		room.emit(RoomEvent.ParticipantDisconnected, second);
		await nextTick();

		expect(agentState.failureReasons.value).toEqual(['Agent left the room unexpectedly.']);
	});

	it('ignores another participant that leaves', async () => {
		const agentState = startAgent();

		participants.value = [agent];
		await nextTick();
		room.emit(RoomEvent.ParticipantDisconnected, agentParticipant('guest'));
		await nextTick();

		expect(agentState.failureReasons.value).toBeNull();
	});

	it('fails when the agent joins but does not finish initializing', async () => {
		vi.useFakeTimers();

		const agentState = startAgent(500);

		participants.value = [agent];
		await nextTick();
		setAgentState('initializing');
		await nextTick();

		vi.advanceTimersByTime(500);
		await nextTick();

		expect(agentState.failureReasons.value).toEqual([
			'Agent joined the room but did not complete initializing.',
		]);
	});

	it('rejects a wait that starts after the agent failed', async () => {
		vi.useFakeTimers();

		const agentState = startAgent(500);

		vi.advanceTimersByTime(500);
		await nextTick();

		expect(agentState.state.value).toBe('failed');
		await expect(agentState.waitUntilConnected()).rejects.toThrow(
			'useAgent().waitUntilConnected - Agent did not join the room.',
		);
		await expect(agentState.waitUntilCouldBeListening()).rejects.toThrow(
			'useAgent().waitUntilCouldBeListening - Agent did not join the room.',
		);
		await expect(agentState.waitUntilFinished()).resolves.toBeUndefined();
	});

	it('does not fail after the timeout when the agent connected', async () => {
		vi.useFakeTimers();

		const agentState = startAgent(500);

		participants.value = [agent];
		await nextTick();
		setAgentState('idle');
		await nextTick();
		setAgentState('listening');
		await nextTick();

		vi.advanceTimersByTime(500);
		await nextTick();

		expect(agentState.state.value).toBe('listening');
	});
});
