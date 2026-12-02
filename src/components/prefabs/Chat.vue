<script setup lang="ts">
import ChatEntry from '@/components/chat/ChatEntry.vue';
import type { MessageFormatter } from '@/components/chat/chat.utils';
import ChatToggle from '@/components/controls/ChatToggle.vue';
import ChatCloseIcon from '@/components/icons/ChatCloseIcon.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useChat } from '@/composables/useChat';
import { useMaybeLayoutContext } from '@/context/layout.context';
import type { ChatOptions, ReceivedChatMessage } from '@livekit/components-core';
import { nextTick, ref, useTemplateRef, watch } from 'vue';

export type ChatProps = LkStyleProps &
  ChatOptions & {
    /** Formats each message body, such as `formatChatMessageLinks`. */
    messageFormatter?: MessageFormatter;
    /** The input placeholder. */
    placeholder?: string;
  };

defineOptions({ name: 'LkChat' });

const props = withDefaults(defineProps<ChatProps>(), {
  messageFormatter: undefined,
  messageDecoder: undefined,
  messageEncoder: undefined,
  channelTopic: undefined,
  placeholder: 'Enter a message...',
});

defineSlots<{
  /** Renders one message. Defaults to a `ChatEntry`. */
  default?: (props: {
    entry: ReceivedChatMessage;
    index: number;
    hideName: boolean;
    hideTimestamp: boolean;
  }) => unknown;
  /** The header text. */
  header?: () => unknown;
}>();

const list = useTemplateRef<HTMLUListElement>('list');
const input = useTemplateRef<HTMLInputElement>('input');
const draft = ref<string>('');

// ChatOptions are read once: the chat's data channel is set up when the component mounts.
const { chatMessages, send, isSending } = useChat({
  options: {
    messageDecoder: props.messageDecoder,
    messageEncoder: props.messageEncoder,
    channelTopic: props.channelTopic,
  },
});

const layout = useMaybeLayoutContext();
let lastReadAt: number = 0;

async function handleSubmit(): Promise<void> {
  const message = draft.value.trim();
  if (!message) return;
  await send(message);
  draft.value = '';
  await nextTick();
  input.value?.focus();
}

watch(
  chatMessages,
  async () => {
    await nextTick();
    if (list.value) list.value.scrollTop = list.value.scrollHeight;
  },
  { flush: 'post' },
);

// Counts the messages that arrived while the chat was hidden, for the chat toggle badge.
watch(
  () => [chatMessages.value, layout?.value.widget.state.value.showChat] as const,
  ([messages, showChat]) => {
    if (!layout || messages.length === 0) return;
    const lastTimestamp = messages[messages.length - 1]!.timestamp;
    if (showChat) {
      lastReadAt = lastTimestamp;
      return;
    }
    const unread = messages.filter((msg) => !lastReadAt || msg.timestamp > lastReadAt).length;
    const { widget } = layout.value;
    if (unread > 0 && widget.state.value.unreadMessages !== unread) {
      widget.dispatch({ msg: 'unread_msg', count: unread });
    }
  },
  { immediate: true },
);

function hideName(index: number): boolean {
  return index >= 1 && chatMessages.value[index - 1]!.from === chatMessages.value[index]!.from;
}

// A shown name always shows its timestamp. Otherwise the timestamp shows after a minute's gap.
function hideTimestamp(index: number): boolean {
  if (!hideName(index)) return false;
  return chatMessages.value[index]!.timestamp - chatMessages.value[index - 1]!.timestamp < 60_000;
}

const styleAttrs = useStyleAttrs(props, () => ['lk-chat']);
</script>

<template>
  <div v-bind="styleAttrs">
    <div class="lk-chat-header">
      <slot name="header">Messages</slot>
      <ChatToggle v-if="layout" class="lk-close-button" aria-label="Close chat">
        <ChatCloseIcon />
      </ChatToggle>
    </div>
    <ul ref="list" class="lk-list lk-chat-messages">
      <template v-for="(entry, index) in chatMessages" :key="entry.id ?? index">
        <slot
          :entry="entry"
          :index="index"
          :hide-name="hideName(index)"
          :hide-timestamp="hideTimestamp(index)"
        >
          <ChatEntry
            :entry="entry"
            :hide-name="hideName(index)"
            :hide-timestamp="hideTimestamp(index)"
            :message-formatter="messageFormatter"
          />
        </slot>
      </template>
    </ul>
    <form class="lk-chat-form" @submit.prevent="handleSubmit">
      <!-- Key events stop here, so typing does not reach shortcuts on the page. -->
      <input
        ref="input"
        v-model="draft"
        class="lk-form-control lk-chat-form-input"
        type="text"
        aria-label="Message"
        :placeholder="placeholder"
        :disabled="isSending"
        @keydown.stop
        @keyup.stop
        @input.stop
      />
      <button type="submit" class="lk-button lk-chat-form-button" :disabled="isSending">
        Send
      </button>
    </form>
  </div>
</template>
