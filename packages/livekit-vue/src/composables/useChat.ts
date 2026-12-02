import {
	log,
	setupChat,
	type ChatOptions,
	type ReceivedChatMessage,
} from '@livekit/components-core';
import { ConnectionState, type Room, type SendTextOptions } from 'livekit-client';
import { computed, ref, shallowRef, watchEffect, type Ref } from 'vue';

import { useEnsureRoomContext } from '@/context/room.context';

import { useConnectionStatus } from './useConnectionStatus';

export interface UseChat {
	readonly chatMessages: Ref<ReceivedChatMessage[]>;
	readonly isSending: Ref<boolean>;
	readonly send: (message: string, options?: SendTextOptions) => Promise<ReceivedChatMessage>;
}

export interface UseChatProps {
	readonly options?: ChatOptions;
	readonly room?: Room;
}

export function useChat(props: UseChatProps = {}): UseChat {
	const room = useEnsureRoomContext(props.room);
	const { connectionState } = useConnectionStatus({ room: room.value });

	const isSendingRef = ref<boolean>(false);
	const chatMessagesRef = shallowRef<ReceivedChatMessage[]>([]);

	const isDisconnected = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Disconnected;
	});

	const chatSetup = computed<ReturnType<typeof setupChat>>(() => {
		return setupChat(room.value, props.options);
	});

	watchEffect((onCleanup) => {
		const messagesSub = chatSetup.value.messageObservable.subscribe({
			next: (messages: ReceivedChatMessage[]) => {
				chatMessagesRef.value = messages;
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
			chatMessagesRef.value = [];
		}

		onCleanup(() => {
			messagesSub.unsubscribe();
			sendingSub.unsubscribe();
		});
	});

	function send(message: string, options?: SendTextOptions): Promise<ReceivedChatMessage> {
		return chatSetup.value.send(message, options);
	}

	const chat: UseChat = {
		isSending: isSendingRef,
		chatMessages: chatMessagesRef,
		send,
	};

	return chat;
}
