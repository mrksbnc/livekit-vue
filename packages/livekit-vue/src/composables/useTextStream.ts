import { log, setupTextStream, type TextStreamData } from '@livekit/components-core';
import {
	ConnectionState,
	type Room,
	type TextStreamHandler,
	type TextStreamWriter,
} from 'livekit-client';
import {
	computed,
	getCurrentScope,
	onScopeDispose,
	ref,
	shallowRef,
	watch,
	type ComputedRef,
	type ShallowRef,
} from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';
import { useObservableState } from '#/internal/index.ts';

import { useConnectionState } from './useConnectionState.ts';

export interface TextStreamInfo {
	readonly id: string;
	readonly topic: string;
	readonly timestamp: number;
	readonly size?: number;
}

export interface UseTextStreamProps {
	readonly topic: string;
	readonly room?: Room;
	readonly onMessage?: TextStreamHandler;
	readonly autoCloseStreams?: boolean;
}

export interface UseTextStream {
	readonly textStreams: Readonly<ShallowRef<TextStreamData[]>>;
	readonly isSending: ComputedRef<boolean>;
	readonly activeWriter: ComputedRef<TextStreamWriter | null>;
	readonly topic: ComputedRef<string>;
	readonly sendText: (text: string) => Promise<TextStreamInfo>;
	readonly streamText: () => Promise<TextStreamWriter>;
	readonly registerHandler: (handler: TextStreamHandler) => void;
	readonly unregisterHandler: () => void;
	readonly closeActiveStream: () => Promise<void>;
}

export function useTextStream(props: UseTextStreamProps): UseTextStream {
	const room = useEnsureRoomContext(props.room);
	const { connectionState } = useConnectionState({ room: room.value });

	const sending = ref<boolean>(false);
	const activeStreamWriter = shallowRef<TextStreamWriter | null>(null);

	const topic = computed<string>(() => {
		return props.topic;
	});

	const isSending = computed<boolean>(() => {
		return sending.value;
	});

	const activeWriter = computed<TextStreamWriter | null>(() => {
		return activeStreamWriter.value;
	});

	const textStreams = useObservableState<TextStreamData[]>(() => {
		return props.onMessage !== undefined || connectionState.value === ConnectionState.Disconnected
			? undefined
			: setupTextStream(room.value, props.topic);
	}, []);

	async function closeActiveStream(): Promise<void> {
		if (activeStreamWriter.value === null) {
			return;
		}

		try {
			await activeStreamWriter.value.close();
			activeStreamWriter.value = null;
		} catch (error) {
			log.error('Error closing text stream writer', error);
		}
	}

	async function sendText(text: string): Promise<TextStreamInfo> {
		if (text.trim() === '') {
			throw new Error('Cannot send empty text');
		}

		sending.value = true;

		try {
			return await room.value.localParticipant.sendText(text, { topic: props.topic });
		} finally {
			sending.value = false;
		}
	}

	async function streamText(): Promise<TextStreamWriter> {
		sending.value = true;

		if ((props.autoCloseStreams ?? true) && activeStreamWriter.value !== null) {
			await closeActiveStream();
		}

		const writer = await room.value.localParticipant.streamText({ topic: props.topic });
		activeStreamWriter.value = writer;

		const originalClose = writer.close.bind(writer);

		writer.close = async (): Promise<void> => {
			await originalClose();
			sending.value = false;
			activeStreamWriter.value = null;
		};

		return writer;
	}

	function registerHandler(handler: TextStreamHandler): void {
		room.value.registerTextStreamHandler(props.topic, handler);
	}

	function unregisterHandler(): void {
		room.value.unregisterTextStreamHandler(props.topic);
	}

	const stop = watch(
		() => [room.value, props.topic, props.onMessage] as const,
		([currentRoom, currentTopic, handler], _previous, onCleanup) => {
			if (handler === undefined) {
				return;
			}

			currentRoom.registerTextStreamHandler(currentTopic, handler);

			onCleanup(() => {
				currentRoom.unregisterTextStreamHandler(currentTopic);
			});
		},
		{ immediate: true },
	);

	if (getCurrentScope() !== undefined) {
		onScopeDispose(() => {
			stop();
			closeActiveStream().catch((error: unknown) => {
				log.error('Error closing text stream writer', error);
			});
		});
	}

	const result: UseTextStream = {
		textStreams,
		topic,
		isSending,
		activeWriter,
		sendText,
		streamText,
		registerHandler,
		unregisterHandler,
		closeActiveStream,
	};

	return result;
}
