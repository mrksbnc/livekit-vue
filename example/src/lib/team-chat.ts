import { useEventListener } from '@vueuse/core';
import { shallowRef, type ShallowRef } from 'vue';

/** Where a message of the team chat was written. */
export type TeamChatOrigin = 'team' | 'call';

export interface TeamChatMessage {
	readonly id: string;
	readonly timestamp: number;
	readonly message: string;
	readonly author: string;
	readonly origin: TeamChatOrigin;
}

const MAX_MESSAGES = 100;

function storageKey(room: string): string {
	return `livekit-vue-example:team-chat:${room}`;
}

function isTeamChatMessage(value: unknown): value is TeamChatMessage {
	if (typeof value !== 'object' || value === null) {
		return false;
	}

	const origin: unknown = Reflect.get(value, 'origin');

	return (
		['id', 'message', 'author'].every((key) => typeof Reflect.get(value, key) === 'string') &&
		typeof Reflect.get(value, 'timestamp') === 'number' &&
		(origin === 'team' || origin === 'call')
	);
}

function load(room: string): TeamChatMessage[] {
	try {
		const value: unknown = JSON.parse(localStorage.getItem(storageKey(room)) ?? '[]');

		return Array.isArray(value) ? value.filter(isTeamChatMessage) : [];
	} catch {
		return [];
	}
}

export interface UseTeamChat {
	readonly messages: Readonly<ShallowRef<readonly TeamChatMessage[]>>;
	readonly post: (message: string, author: string, origin: TeamChatOrigin) => void;
}

/**
 * A stand-in for a chat outside the call, such as a Slack channel. It keeps the messages of a room
 * in `localStorage`, and the `storage` event brings a new message to the other tabs of this
 * browser. A real bridge would run on your server instead, and reach every participant.
 */
export function useTeamChat(room: string): UseTeamChat {
	const messages = shallowRef<readonly TeamChatMessage[]>(load(room));

	function post(message: string, author: string, origin: TeamChatOrigin): void {
		const entry: TeamChatMessage = {
			id: crypto.randomUUID(),
			timestamp: Date.now(),
			message,
			author,
			origin,
		};

		messages.value = [...load(room), entry].slice(-MAX_MESSAGES);
		localStorage.setItem(storageKey(room), JSON.stringify(messages.value));
	}

	useEventListener(window, 'storage', (event) => {
		if (event.key === storageKey(room)) {
			messages.value = load(room);
		}
	});

	return { messages, post };
}
