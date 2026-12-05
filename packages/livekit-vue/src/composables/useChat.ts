import {
	log,
	setupChat,
	type ChatOptions,
	type ReceivedChatMessage,
} from '@livekit/components-core';
import { ConnectionState, type Room, type SendTextOptions } from 'livekit-client';
import {
	computed,
	ref,
	shallowRef,
	toValue,
	watch,
	watchEffect,
	type MaybeRefOrGetter,
	type Ref,
} from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

import { useConnectionStatus } from './useConnectionStatus.ts';

/** Who wrote a message that came from outside the room, such as a Slack channel. */
export interface ChatAuthor {
	readonly name: string;
	readonly identity?: string;
}

/** A message from outside the room. It has an `author` and no `from` participant. */
export type ExternalChatMessage = ReceivedChatMessage & {
	readonly author: ChatAuthor;
	/** Where the message came from, such as `Slack`. The chat shows it beside the name. */
	readonly source?: string;
};

/** A message to add with `addMessage`. The id and the time default to new ones. */
export interface ExternalChatMessageInput {
	readonly id?: string;
	readonly message: string;
	readonly author: ChatAuthor;
	readonly timestamp?: number;
	readonly source?: string;
}

export interface UseChat {
	/** The messages of the room and the external messages, the oldest first. */
	readonly chatMessages: Ref<ReceivedChatMessage[]>;
	readonly isSending: Ref<boolean>;
	readonly send: (message: string, options?: SendTextOptions) => Promise<ReceivedChatMessage>;
	/** Adds a message from outside the room. Only this chat shows it: nobody else receives it. */
	readonly addMessage: (message: ExternalChatMessageInput) => ExternalChatMessage;
}

export interface UseChatProps {
	readonly options?: ChatOptions;
	readonly room?: Room;
	/** Messages from outside the room, merged with the messages of the room by time. */
	readonly externalMessages?: MaybeRefOrGetter<readonly ExternalChatMessage[] | undefined>;
}

export function isExternalChatMessage(
	message: ReceivedChatMessage,
): message is ExternalChatMessage {
	return 'author' in message && message.author !== undefined;
}

let externalMessageCounter = 0;

export function useChat(props: UseChatProps = {}): UseChat {
	const room = useEnsureRoomContext(props.room);
	const { connectionState } = useConnectionStatus({ room: room.value });

	const isSendingRef = ref<boolean>(false);
	const roomMessages = shallowRef<ReceivedChatMessage[]>([]);
	const addedMessages = shallowRef<ExternalChatMessage[]>([]);
	const chatMessagesRef = shallowRef<ReceivedChatMessage[]>([]);

	const isDisconnected = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Disconnected;
	});

	const chatSetup = shallowRef<ReturnType<typeof setupChat>>(setupChat(room.value, props.options));

	// The core chat ends when the room disconnects: it completes its messages and removes its stream
	// handlers. So the next connection of the same room needs a new one.
	watch(
		[room, isDisconnected, () => props.options] as const,
		([currentRoom, , options]) => {
			chatSetup.value = setupChat(currentRoom, options);
		},
		{ flush: 'sync' },
	);

	watchEffect((onCleanup) => {
		const messagesSub = chatSetup.value.messageObservable.subscribe({
			next: (messages: ReceivedChatMessage[]) => {
				roomMessages.value = messages;
			},
			error: (error: unknown) => {
				log.error('Error subscribing to chat messages:', error);
			},
		});

		const sendingSub = chatSetup.value.isSendingObservable.subscribe({
			next: (isSending: boolean) => {
				isSendingRef.value = isSending;
			},
			error: (error: unknown) => {
				log.error('Error subscribing to chat sending state:', error);
			},
		});

		if (isDisconnected.value) {
			roomMessages.value = [];
		}

		onCleanup(() => {
			messagesSub.unsubscribe();
			sendingSub.unsubscribe();
		});
	});

	watch(
		[roomMessages, addedMessages, () => toValue(props.externalMessages)],
		([fromRoom, added, external]) => {
			chatMessagesRef.value =
				added.length === 0 && (external === undefined || external.length === 0)
					? fromRoom
					: [...fromRoom, ...(external ?? []), ...added].toSorted(
							(a, b) => a.timestamp - b.timestamp,
						);
		},
		{ immediate: true, flush: 'sync' },
	);

	function addMessage(input: ExternalChatMessageInput): ExternalChatMessage {
		externalMessageCounter += 1;

		const message: ExternalChatMessage = {
			id: input.id ?? `external-${externalMessageCounter}`,
			message: input.message,
			timestamp: input.timestamp ?? Date.now(),
			author: input.author,
			source: input.source,
		};

		addedMessages.value = [...addedMessages.value, message];

		return message;
	}

	function send(message: string, options?: SendTextOptions): Promise<ReceivedChatMessage> {
		return chatSetup.value.send(message, options);
	}

	const chat: UseChat = {
		isSending: isSendingRef,
		chatMessages: chatMessagesRef,
		send,
		addMessage,
	};

	return chat;
}
