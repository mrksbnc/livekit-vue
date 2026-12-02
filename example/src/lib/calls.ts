import { ref, type Ref } from 'vue';

export type CallKind = 'video' | 'audio';

export interface RecentRoom {
	name: string;
	kind: CallKind;
}

const STORAGE_KEY = 'livekit-vue-example:recent-rooms';
const MAX_RECENT_ROOMS = 5;
const ROOM_WORDS = ['north', 'amber', 'quiet', 'river', 'cedar', 'harbor', 'slate', 'meadow'];

function isRecentRoom(value: unknown): value is RecentRoom {
	return (
		typeof value === 'object' &&
		value !== null &&
		'name' in value &&
		typeof value.name === 'string' &&
		'kind' in value &&
		(value.kind === 'video' || value.kind === 'audio')
	);
}

function loadRecentRooms(): RecentRoom[] {
	try {
		const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

		return Array.isArray(value) ? value.filter(isRecentRoom) : [];
	} catch {
		return [];
	}
}

const recentRooms = ref<RecentRoom[]>(loadRecentRooms());

export interface UseRecentRooms {
	recentRooms: Ref<RecentRoom[]>;
	addRecentRoom: (room: RecentRoom) => void;
}

/** The rooms you joined last, newest first, kept in `localStorage`. */
export function useRecentRooms(): UseRecentRooms {
	function addRecentRoom(room: RecentRoom): void {
		const others = recentRooms.value.filter(
			(recent) => recent.name !== room.name || recent.kind !== room.kind,
		);

		recentRooms.value = [room, ...others].slice(0, MAX_RECENT_ROOMS);
		localStorage.setItem(STORAGE_KEY, JSON.stringify(recentRooms.value));
	}

	return { recentRooms, addRecentRoom };
}

function pickRoomWord(): string {
	return ROOM_WORDS[Math.floor(Math.random() * ROOM_WORDS.length)] ?? 'room';
}

/** Makes a room name such as `quiet-river-42`. */
export function createRoomName(): string {
	return `${pickRoomWord()}-${pickRoomWord()}-${Math.floor(Math.random() * 90 + 10)}`;
}

/** Turns what someone typed into a room name: lowercase words joined with dashes. */
export function toRoomName(value: string): string {
	return value
		.trim()
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/gu, '-')
		.replaceAll(/^-+|-+$/gu, '')
		.slice(0, 64);
}

export const CALL_KINDS: Record<CallKind, { label: string; description: string }> = {
	video: {
		label: 'Video call',
		description: 'Camera, microphone and screen share, in a grid of everyone in the room.',
	},
	audio: {
		label: 'Audio call',
		description: 'Microphone only, with a tile and a speaking indicator for each participant.',
	},
};
