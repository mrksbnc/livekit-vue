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
	shallowReadonly,
	shallowRef,
	watch,
	type ComputedRef,
	type ShallowRef,
} from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';
import { isBrowser } from '#/internal/index.ts';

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
	/** Gives the topic to this handler, in place of `onMessage` and of `textStreams`. */
	readonly registerHandler: (handler: TextStreamHandler) => void;
	/** Takes the topic from that handler: `onMessage` listens again, or `textStreams` collects. */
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

	const textStreams = shallowRef<TextStreamData[]>([]);
	/** The handler that `registerHandler` set. It takes the place of `onMessage`. */
	const registeredHandler = shallowRef<TextStreamHandler | undefined>(undefined);

	const handler = computed<TextStreamHandler | undefined>(() => {
		return registeredHandler.value ?? props.onMessage;
	});

	const isDisconnected = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Disconnected;
	});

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

	function registerHandler(next: TextStreamHandler): void {
		registeredHandler.value = next;
	}

	function unregisterHandler(): void {
		registeredHandler.value = undefined;
	}

	// A room takes one handler for a topic. So one watcher gives the topic either to the handler
	// of the caller, or to the collector of `textStreams`, and takes it from the one before
	// first. It runs at once, so that `registerHandler` has registered when it returns.
	const stop = watch(
		[room, () => props.topic, handler, isDisconnected],
		([currentRoom, currentTopic, currentHandler, disconnected], _previous, onCleanup) => {
			textStreams.value = [];

			if (currentHandler !== undefined) {
				currentRoom.registerTextStreamHandler(currentTopic, currentHandler);

				onCleanup(() => {
					currentRoom.unregisterTextStreamHandler(currentTopic);
				});

				return;
			}

			if (disconnected || !isBrowser()) {
				return;
			}

			const subscription = setupTextStream(currentRoom, currentTopic).subscribe((streams) => {
				textStreams.value = streams;
			});

			onCleanup(() => {
				subscription.unsubscribe();
			});
		},
		{ immediate: true, flush: 'sync' },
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
		textStreams: shallowReadonly(textStreams),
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
