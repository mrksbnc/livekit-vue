import { setupDataMessageHandler, type ReceivedDataMessage } from '@livekit/components-core';
import type { DataPublishOptions } from 'livekit-client';
import { computed, ref, shallowRef, watchEffect, type Ref, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseDataChannelProps<T extends string | undefined = undefined> {
	readonly topic?: T;
	readonly onMessage?: (msg: ReceivedDataMessage<T>) => void;
}

export interface UseDataChannel<T extends string | undefined = undefined> {
	readonly isSending: Ref<boolean>;
	readonly send: (payload: Uint8Array, options?: DataPublishOptions) => Promise<void>;
	readonly message: ShallowRef<ReceivedDataMessage<T> | undefined>;
}

export function useDataChannel<T extends string>(props: UseDataChannelProps<T>): UseDataChannel<T>;
export function useDataChannel(onMessage?: (msg: ReceivedDataMessage) => void): UseDataChannel;
export function useDataChannel<T extends string>(
	topicOrCallbackOrProps?: T | ((msg: ReceivedDataMessage) => void) | UseDataChannelProps<T>,
	callback?: (msg: ReceivedDataMessage<T>) => void,
): UseDataChannel<T> {
	let onMessage: ((msg: ReceivedDataMessage<T>) => void) | undefined;
	let topic: T | undefined;

	if (typeof topicOrCallbackOrProps === 'function') {
		onMessage = topicOrCallbackOrProps;
	} else if (typeof topicOrCallbackOrProps === 'object') {
		topic = topicOrCallbackOrProps.topic;
		onMessage = topicOrCallbackOrProps.onMessage;
	} else {
		topic = topicOrCallbackOrProps;
		onMessage = callback;
	}

	const room = useEnsureRoomContext();

	const isSending = ref<boolean>(false);
	const message = shallowRef<ReceivedDataMessage<T> | undefined>(undefined);

	const dataHandler = computed<ReturnType<typeof setupDataMessageHandler<T>>>(() => {
		return setupDataMessageHandler(room.value, topic, onMessage);
	});

	async function send(payload: Uint8Array, options?: DataPublishOptions): Promise<void> {
		await dataHandler.value.send(payload, options);
	}

	watchEffect((onCleanup) => {
		const handler = dataHandler.value;

		const msgSub = handler.messageObservable.subscribe((receivedMsg) => {
			message.value = receivedMsg;
		});

		const sendSub = handler.isSendingObservable.subscribe((status) => {
			isSending.value = status;
		});

		onCleanup(() => {
			msgSub.unsubscribe();
			sendSub.unsubscribe();
		});
	});

	const dataChannel: UseDataChannel<T> = {
		message,
		send,
		isSending,
	};

	return dataChannel;
}
