import { log } from '@livekit/components-core';
import type { Decorator, Parameters } from '@storybook/vue3-vite';
import { Participant, ParticipantEvent, Room, RoomEvent, Track } from 'livekit-client';
import { defineComponent, h, onBeforeUnmount, onMounted } from 'vue';

import { person } from '#stories/support/people.ts';
import { acceptAttributes, raiseHands } from '#stories/support/raised-hands.ts';
import {
	LayoutContextProvider,
	ParticipantContextProvider,
	RoomContextProvider,
	useRoomContext,
} from '@mrksbnc/livekit-vue';

export const MOCK_PARTICIPANT = {
	sid: 'PA_mock',
	identity: 'ada',
	name: 'Ada Lovelace',
	metadata: '',
} as const;

const FULL_PERMISSIONS = {
	canSubscribe: true,
	canPublish: true,
	canPublishData: true,
	canPublishSources: [],
	canUpdateMetadata: true,
	hidden: false,
	recorder: false,
	agent: false,
};

function participantCount(value: unknown): number {
	const count = Number(value);

	return Number.isInteger(count) && count > 0 ? count : 4;
}

const CAMERA_WIDTH = 640;
const CAMERA_HEIGHT = 360;

function paintCamera(room: Room): void {
	const track = room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
	const media = track?.mediaStreamTrack;
	const canvas = media !== undefined && 'canvas' in media ? media.canvas : undefined;

	if (!(canvas instanceof HTMLCanvasElement)) {
		return;
	}

	canvas.width = CAMERA_WIDTH;
	canvas.height = CAMERA_HEIGHT;
	const ctx = canvas.getContext('2d');

	if (ctx === null) {
		return;
	}

	const wall = ctx.createLinearGradient(0, 0, CAMERA_WIDTH, CAMERA_HEIGHT);
	wall.addColorStop(0, '#3b3a37');
	wall.addColorStop(1, '#1f1e1c');
	ctx.fillStyle = wall;
	ctx.fillRect(0, 0, CAMERA_WIDTH, CAMERA_HEIGHT);

	const light = ctx.createRadialGradient(470, 70, 10, 470, 70, 260);
	light.addColorStop(0, 'rgb(255 236 200 / 0.35)');
	light.addColorStop(1, 'rgb(255 236 200 / 0)');
	ctx.fillStyle = light;
	ctx.fillRect(0, 0, CAMERA_WIDTH, CAMERA_HEIGHT);

	ctx.fillStyle = '#121212';
	ctx.beginPath();
	ctx.ellipse(320, 400, 165, 135, 0, Math.PI, 0);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(320, 170, 62, 76, 0, 0, Math.PI * 2);
	ctx.fill();
}

/** Gives each simulated participant a name, and some of them an avatar in their metadata. */
function introduce(room: Room): void {
	let index = 0;

	for (const participant of room.remoteParticipants.values()) {
		const { name, avatar } = person(index);

		index += 1;
		Object.assign(participant, {
			name,
			metadata: avatar === undefined ? '' : JSON.stringify({ avatar }),
		});
		participant.emit(ParticipantEvent.ParticipantNameChanged, name);
		participant.emit(ParticipantEvent.ParticipantMetadataChanged, undefined);
	}
}

let connection: RTCPeerConnection | undefined;

/**
 * The client constructs the receiver of a simulated microphone, which browsers do not allow. Takes
 * it from a connection instead.
 */
function allowReceivers(): void {
	if (connection !== undefined) {
		return;
	}

	const source = new RTCPeerConnection();

	connection = source;
	globalThis.RTCRtpReceiver = new Proxy(RTCRtpReceiver, {
		construct: () => source.addTransceiver('audio').receiver,
	});
}

interface SimulationOptions {
	/** Whether the participants publish a microphone. */
	readonly audio?: boolean;
	/** The positions of the remote participants with a raised hand, the first one first. */
	readonly raisedHands?: readonly number[];
}

async function simulate(
	room: Room,
	count: number,
	{ audio = false, raisedHands = [] }: SimulationOptions,
): Promise<void> {
	if (audio) {
		allowReceivers();
	}

	await room.simulateParticipants({
		participants: { count, video: false, audio },
		publish: { audio: true, video: true, useRealTracks: false },
	});
	introduce(room);
	paintCamera(room);
	acceptAttributes(room);
	raiseHands(room, raisedHands);
	Object.assign(room.localParticipant, { permissions: FULL_PERMISSIONS });
	room.localParticipant.emit(ParticipantEvent.ParticipantPermissionsChanged, undefined);
}

function simulationOptions(parameters: Parameters): SimulationOptions {
	const { participantAudio, raisedHands } = parameters;

	return {
		audio: participantAudio === true,
		raisedHands: Array.isArray(raisedHands) ? raisedHands.map(Number) : [],
	};
}

/** A room with `count` simulated participants, which leaves them when the story unmounts. */
export function useSimulatedRoom(count: number, options: SimulationOptions = {}): Room {
	const room = new Room();

	simulate(room, count, options).catch((error: unknown) => {
		log.error('Failed to simulate the room', error);
	});

	onBeforeUnmount(() => {
		room.disconnect().catch(() => undefined);
	});

	return room;
}

export const withRoom: Decorator = (story, context) => {
	const count = participantCount(context.globals.participantCount);

	return defineComponent({
		name: 'SimulatedRoom',
		setup() {
			const room = useSimulatedRoom(count, simulationOptions(context.parameters));

			return () => h(RoomContextProvider, { room }, { default: () => h(story()) });
		},
	});
};

const SPEAK_DELAY = 1000;

/** Makes the participant who joined last speak, a moment after the story renders. */
export const withLastParticipantSpeaking: Decorator = (story) => {
	return defineComponent({
		name: 'LastParticipantSpeaking',
		setup() {
			const room = useRoomContext();
			let timer: ReturnType<typeof setTimeout> | undefined;

			function speak(): void {
				const speaker = [...room.value.remoteParticipants.values()].at(-1);

				if (speaker !== undefined) {
					speaker.audioLevel = 1;
					speaker.setIsSpeaking(true);
					room.value.emit(RoomEvent.ActiveSpeakersChanged, [speaker]);
				}
			}

			onMounted(() => {
				timer = setTimeout(speak, SPEAK_DELAY);
			});

			onBeforeUnmount(() => {
				clearTimeout(timer);
			});

			return () => h(story());
		},
	});
};

export const withParticipant: Decorator = (story) => {
	return defineComponent({
		name: 'MockParticipant',
		setup() {
			const participant = new Participant(
				MOCK_PARTICIPANT.sid,
				MOCK_PARTICIPANT.identity,
				MOCK_PARTICIPANT.name,
				MOCK_PARTICIPANT.metadata,
			);

			return () => h(ParticipantContextProvider, { participant }, { default: () => h(story()) });
		},
	});
};

export const withLayout: Decorator = (story) => {
	return defineComponent({
		name: 'LayoutContext',
		setup() {
			return () => h(LayoutContextProvider, null, { default: () => h(story()) });
		},
	});
};

export const withStage: Decorator = (story) => {
	return defineComponent({
		name: 'Stage',
		setup() {
			return () => h('div', { class: 'sb-stage' }, [h(story())]);
		},
	});
};

export const withToastStage: Decorator = (story) => {
	return defineComponent({
		name: 'ToastStage',
		setup() {
			return () => h('div', { class: 'sb-toast-stage' }, [h(story())]);
		},
	});
};
