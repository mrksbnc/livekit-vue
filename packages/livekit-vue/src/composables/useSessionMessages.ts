import type {
	ReceivedAgentTranscriptionMessage,
	ReceivedChatMessage,
	ReceivedMessage,
	ReceivedUserTranscriptionMessage,
	TextStreamData,
} from '@livekit/components-core';
import type { Participant, SendTextOptions } from 'livekit-client';
import { computed, nextTick, watch, type ComputedRef, type Ref } from 'vue';

import { useEnsureSession } from '#/context/session.context.ts';
import { TypedEmitter } from '#/internal/emitter.ts';

import { useChat } from './useChat.ts';
import type { UseSession } from './useSession.ts';
import { useTranscriptions } from './useTranscriptions.ts';

export const MESSAGES_EVENT = {
	MESSAGE_RECEIVED: 'messageReceived',
} as const;

export type MessagesEvent = (typeof MESSAGES_EVENT)[keyof typeof MESSAGES_EVENT];

export interface MessagesCallbacks {
	readonly messageReceived: (message: ReceivedMessage) => void;
}

export interface UseSessionMessagesInternal {
	readonly emitter: TypedEmitter<MessagesCallbacks>;
}

export interface UseSessionMessages {
	readonly messages: ComputedRef<ReceivedMessage[]>;
	readonly isSending: Ref<boolean>;
	readonly send: (message: string, options?: SendTextOptions) => Promise<ReceivedChatMessage>;
	readonly internal: UseSessionMessagesInternal;
}

export function useSessionMessages(session?: UseSession): UseSessionMessages {
	const { room, internal } = useEnsureSession(session).value;
	const { agent } = internal;
	const emitter = new TypedEmitter<MessagesCallbacks>();
	const firstReceivedAt = new Map<string, number>();
	const announced = new Set<string>();

	const { transcriptions } = useTranscriptions({ room });
	const chat = useChat({ room });

	function sender(identity: string): Participant | undefined {
		const agentParticipants = [
			agent.internal.agentParticipant.value,
			agent.internal.workerParticipant.value,
		];

		const known = agentParticipants.find((participant) => {
			return participant?.identity === identity;
		});

		if (known !== undefined && known !== null) {
			return known;
		}

		return Array.from(room.remoteParticipants.values()).find((participant) => {
			return participant.identity === identity;
		});
	}

	function toMessage(
		transcription: TextStreamData,
	): ReceivedUserTranscriptionMessage | ReceivedAgentTranscriptionMessage {
		const { identity } = transcription.participantInfo;
		const common = {
			message: transcription.text,
			id: transcription.streamInfo.id,
			timestamp: transcription.streamInfo.timestamp,
			attributes: transcription.streamInfo.attributes,
		};

		if (identity === room.localParticipant.identity) {
			return { ...common, type: 'userTranscript', from: room.localParticipant };
		}

		return { ...common, type: 'agentTranscript', from: sender(identity) };
	}

	function arrivalOf(message: ReceivedMessage): number {
		return firstReceivedAt.get(message.id) ?? 0;
	}

	function announce(list: ReceivedMessage[]): void {
		for (const message of list) {
			if (announced.has(message.id)) {
				continue;
			}

			announced.add(message.id);
			emitter.emit(MESSAGES_EVENT.MESSAGE_RECEIVED, message);
		}
	}

	const messages = computed<ReceivedMessage[]>(() => {
		const merged: ReceivedMessage[] = [
			...transcriptions.value.map(toMessage),
			...chat.chatMessages.value,
		];
		const now = Date.now();

		for (const message of merged) {
			if (!firstReceivedAt.has(message.id)) {
				firstReceivedAt.set(message.id, now);
			}
		}

		return merged.toSorted((a, b) => {
			return arrivalOf(a) - arrivalOf(b);
		});
	});

	/**
	 * Forgets the messages that are gone. The lists are empty again after a disconnect, and without
	 * this, the ids of every session would stay for as long as the composable lives.
	 */
	function prune(list: ReceivedMessage[]): void {
		if (firstReceivedAt.size <= list.length) {
			return;
		}

		const current = new Set<string>(list.map((message) => message.id));

		for (const id of firstReceivedAt.keys()) {
			if (!current.has(id)) {
				firstReceivedAt.delete(id);
				announced.delete(id);
			}
		}
	}

	watch(messages, (list) => {
		announce(list);
		prune(list);
	});

	nextTick(() => {
		announce(messages.value);
	}).catch(() => undefined);

	const sessionMessages: UseSessionMessages = {
		messages,
		isSending: chat.isSending,
		send: chat.send,
		internal: { emitter },
	};

	return sessionMessages;
}
