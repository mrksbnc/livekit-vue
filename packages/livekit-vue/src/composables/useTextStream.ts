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

	/** The sends, and the streams that open, that are on their way. */
	const pending = ref<number>(0);
	const activeStreamWriter = shallowRef<TextStreamWriter | null>(null);

	const topic = computed<string>(() => {
		return props.topic;
	});

	const isSending = computed<boolean>(() => {
		return pending.value > 0 || activeStreamWriter.value !== null;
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
		const writer = activeStreamWriter.value;

		if (writer === null) {
			return;
		}

		try {
			// The writer removes itself from the state when it closes.
			await writer.close();
		} catch (error) {
			log.error('Error closing text stream writer', error);
		}
	}

	async function sendText(text: string): Promise<TextStreamInfo> {
		if (text.trim() === '') {
			throw new Error('Cannot send empty text');
		}

		pending.value += 1;

		try {
			return await room.value.localParticipant.sendText(text, { topic: props.topic });
		} finally {
			pending.value -= 1;
		}
	}

	async function streamText(): Promise<TextStreamWriter> {
		pending.value += 1;

		try {
			if ((props.autoCloseStreams ?? true) && activeStreamWriter.value !== null) {
				await closeActiveStream();
			}

			const writer = await room.value.localParticipant.streamText({ topic: props.topic });
			const originalClose = writer.close.bind(writer);

			writer.close = async (): Promise<void> => {
				await originalClose();

				// A writer that a newer one replaced is not the active one any more, and its close
				// must not end the newer one here.
				if (activeStreamWriter.value === writer) {
					activeStreamWriter.value = null;
				}
			};

			activeStreamWriter.value = writer;

			return writer;
		} finally {
			pending.value -= 1;
		}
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
