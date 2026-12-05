import { Room, Track } from 'livekit-client';
import { onBeforeUnmount, ref, type Ref } from 'vue';

import { fetchConnectionDetails } from './api.ts';

/**
 * The most test participants at a time. The grid fits 25 tiles on a wide screen, so 28 and you
 * make two pages; a narrower window or the open chat pages sooner.
 */
export const MAX_TEST_PARTICIPANTS = 28;

/** How many test participants one click adds. */
export const TEST_PARTICIPANT_STEP = 4;

const NAMES = [
	'Ada Lovelace',
	'Alan Turing',
	'Grace Hopper',
	'Linus Torvalds',
	'Margaret Hamilton',
	'Dennis Ritchie',
	'Barbara Liskov',
	'Ken Thompson',
	'Frances Allen',
	'Edsger Dijkstra',
	'Radia Perlman',
	'Tim Berners-Lee',
	'Hedy Lamarr',
	'John McCarthy',
	'Katherine Johnson',
	'Donald Knuth',
	'Annie Easley',
	'Claude Shannon',
	'Joan Clarke',
	'Niklaus Wirth',
	'Karen Jones',
	'Leslie Lamport',
	'Evelyn Boyd',
	'Bjarne Stroustrup',
	'Mary Allen',
	'Guido Rossum',
	'Sophie Wilson',
	'Vint Cerf',
];

interface TestParticipant {
	readonly room: Room;
	readonly stop: () => void;
}

/**
 * Draws a name on a canvas a few times a second and returns it as a video track, so a test
 * participant has a camera without a device.
 */
function createCanvasTrack(
	name: string,
	hue: number,
): { track: MediaStreamTrack; stop: () => void } {
	const canvas = document.createElement('canvas');
	canvas.width = 320;
	canvas.height = 180;
	const context = canvas.getContext('2d');

	function draw(): void {
		if (context === null) {
			return;
		}

		context.fillStyle = `hsl(${hue} 45% 28%)`;
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.fillStyle = 'white';
		context.font = '600 24px system-ui, sans-serif';
		context.textAlign = 'center';
		context.fillText(name, canvas.width / 2, canvas.height / 2);
		context.font = '14px ui-monospace, monospace';
		context.fillText(new Date().toLocaleTimeString(), canvas.width / 2, canvas.height / 2 + 28);
	}

	draw();
	const timer = setInterval(draw, 500);
	const track = canvas.captureStream(4).getVideoTracks().at(0);

	if (track === undefined) {
		clearInterval(timer);
		throw new Error('The browser could not capture a canvas.');
	}

	return {
		track,
		stop: () => {
			clearInterval(timer);
			track.stop();
		},
	};
}

/**
 * Connects one participant to `room` from this tab. Every third one joins without a camera, so
 * the grid shows avatars as well as video. It subscribes to nothing, to spare the bandwidth.
 */
async function connect(roomName: string, index: number): Promise<TestParticipant> {
	const name = NAMES[index % NAMES.length] ?? `Guest ${index + 1}`;
	const details = await fetchConnectionDetails(roomName, name);
	const room = new Room({ adaptiveStream: false, dynacast: false });

	await room.connect(details.serverUrl, details.token, { autoSubscribe: false });

	if (index % 3 === 2) {
		return { room, stop: () => undefined };
	}

	const canvas = createCanvasTrack(name, (index * 47) % 360);

	await room.localParticipant.publishTrack(canvas.track, {
		source: Track.Source.Camera,
		simulcast: false,
	});

	return { room, stop: canvas.stop };
}

export interface UseTestParticipants {
	readonly count: Ref<number>;
	readonly busy: Ref<boolean>;
	readonly error: Ref<string | undefined>;
	/** Adds up to `TEST_PARTICIPANT_STEP` participants, and stops at `MAX_TEST_PARTICIPANTS`. */
	readonly add: () => Promise<void>;
	/** Disconnects every test participant. */
	readonly clear: () => Promise<void>;
}

/**
 * Fills `room` with test participants from this tab, to try the grid with many people. Each one
 * takes a token from `/api/token`, like any participant, and leaves when the component unmounts.
 */
export function useTestParticipants(roomName: string): UseTestParticipants {
	const participants: TestParticipant[] = [];
	const count = ref<number>(0);
	const busy = ref<boolean>(false);
	const error = ref<string>();
	let next = 0;

	async function add(): Promise<void> {
		const amount = Math.min(TEST_PARTICIPANT_STEP, MAX_TEST_PARTICIPANTS - participants.length);

		if (busy.value || amount <= 0) {
			return;
		}

		busy.value = true;
		error.value = undefined;

		const results = await Promise.allSettled(
			Array.from({ length: amount }, () => connect(roomName, next++)),
		);

		for (const result of results) {
			if (result.status === 'fulfilled') {
				participants.push(result.value);
			} else {
				error.value =
					result.reason instanceof Error ? result.reason.message : String(result.reason);
			}
		}

		count.value = participants.length;
		busy.value = false;
	}

	async function clear(): Promise<void> {
		const leaving = participants.splice(0);

		count.value = 0;
		await Promise.allSettled(
			leaving.map(async ({ room, stop }) => {
				stop();
				await room.disconnect();
			}),
		);
	}

	onBeforeUnmount(() => {
		clear().catch(() => undefined);
	});

	return { count, busy, error, add, clear };
}
