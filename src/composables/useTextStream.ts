import { useEnsureRoomContext } from '@/context/room.context';
import { useObservableState } from '@/internal';
import { setupTextStream, type TextStreamData } from '@livekit/components-core';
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
  type Ref,
  type ShallowRef,
} from 'vue';
import { useConnectionState } from './useConnectionState';

export type TextStreamInfo = {
  id: string;
  topic: string;
  timestamp: number;
  size?: number;
};

export type UseTextStreamProps = {
  topic: string;
  /** The room to use in place of the room context. */
  room?: Room;
  /**
   * Handles each incoming stream yourself. A topic takes one handler, so while this is set the
   * composable does not collect `textStreams`.
   */
  onMessage?: TextStreamHandler;
  /** Closes the open writer before `streamText` opens another. Defaults to true. */
  autoCloseStreams?: boolean;
};

export type UseTextStream = {
  /** The streams received on the topic, with their text so far. Empty while disconnected. */
  textStreams: Readonly<ShallowRef<TextStreamData[]>>;
  isSending: ComputedRef<boolean>;
  activeWriter: ComputedRef<TextStreamWriter | null>;
  topic: ComputedRef<string>;
  sendText: (text: string) => Promise<TextStreamInfo>;
  streamText: () => Promise<TextStreamWriter>;
  registerHandler: (handler: TextStreamHandler) => void;
  unregisterHandler: () => void;
  closeActiveStream: () => Promise<void>;
};

export function useTextStream(props: UseTextStreamProps): UseTextStream {
  const room = useEnsureRoomContext(props.room);
  const { connectionState } = useConnectionState({ room: room.value });

  const sending: Ref<boolean> = ref(false);
  const activeStreamWriter = shallowRef<TextStreamWriter | null>(null);

  const topic = computed<string>(() => props.topic);
  const isSending = computed<boolean>(() => sending.value);
  const activeWriter = computed<TextStreamWriter | null>(() => activeStreamWriter.value);

  // The core caches one observable per room and topic, so callers share the handler.
  const textStreams = useObservableState<TextStreamData[]>(
    () =>
      props.onMessage || connectionState.value === ConnectionState.Disconnected
        ? undefined
        : setupTextStream(room.value, props.topic),
    [],
  );

  const closeActiveStream = async (): Promise<void> => {
    if (activeStreamWriter.value) {
      try {
        await activeStreamWriter.value.close();
        activeStreamWriter.value = null;
      } catch (e) {
        console.error('Error closing text stream writer', e);
      }
    }
  };

  const sendText = async (text: string): Promise<TextStreamInfo> => {
    if (!text.trim()) {
      throw new Error('Cannot send empty text');
    }

    sending.value = true;
    try {
      return await room.value.localParticipant.sendText(text, { topic: props.topic });
    } finally {
      sending.value = false;
    }
  };

  const streamText = async (): Promise<TextStreamWriter> => {
    sending.value = true;

    if ((props.autoCloseStreams ?? true) && activeStreamWriter.value) {
      await closeActiveStream();
    }

    const writer = await room.value.localParticipant.streamText({ topic: props.topic });
    activeStreamWriter.value = writer;

    const originalClose = writer.close;
    writer.close = async () => {
      const result = await originalClose.call(writer);
      sending.value = false;
      activeStreamWriter.value = null;
      return result;
    };

    return writer;
  };

  const registerHandler = (handler: TextStreamHandler): void => {
    room.value.registerTextStreamHandler(props.topic, handler);
  };

  const unregisterHandler = (): void => {
    room.value.unregisterTextStreamHandler(props.topic);
  };

  const stop = watch(
    () => [room.value, props.topic, props.onMessage] as const,
    ([currentRoom, currentTopic, handler], _previous, onCleanup) => {
      if (!currentRoom || !handler) return;
      currentRoom.registerTextStreamHandler(currentTopic, handler);
      onCleanup(() => currentRoom.unregisterTextStreamHandler(currentTopic));
    },
    { immediate: true },
  );

  if (getCurrentScope()) {
    onScopeDispose(() => {
      stop();
      void closeActiveStream();
    });
  }

  return {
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
}
