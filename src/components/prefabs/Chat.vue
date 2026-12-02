<template>
	<div v-bind="styleAttrs">
		<div class="lk-chat-header">
			<slot name="header">Messages</slot>
			<ChatToggle
				v-if="layout !== undefined"
				class="lk-close-button"
				aria-label="Close chat"
			>
				<ChatCloseIcon />
			</ChatToggle>
		</div>
		<ul
			ref="list"
			class="lk-list lk-chat-messages"
		>
			<template
				v-for="(entry, index) in chatMessages"
				:key="entry.id ?? index"
			>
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
		<form
			class="lk-chat-form"
			@submit.prevent="handleSubmit"
		>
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
			<button
				type="submit"
				class="lk-button lk-chat-form-button"
				aria-label="Send"
				title="Send"
				:disabled="isSending || draft.trim() === ''"
			>
				<svg
					class="lk-icon"
					aria-hidden="true"
					focusable="false"
					viewBox="0 0 16 16"
					width="16"
					height="16"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
				</svg>
			</button>
		</form>
	</div>
</template>

<script setup lang="ts">
	import type { ChatOptions, ReceivedChatMessage } from '@livekit/components-core';
	import { nextTick, ref, useTemplateRef, watch } from 'vue';

	import type { MessageFormatter } from '@/components/chat/chat.utils';
	import ChatEntry from '@/components/chat/ChatEntry.vue';
	import ChatToggle from '@/components/controls/ChatToggle.vue';
	import ChatCloseIcon from '@/components/icons/ChatCloseIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useChat } from '@/composables/useChat';
	import { useMaybeLayoutContext } from '@/context/layout.context';

	export interface ChatProps extends LkStyleProps, ChatOptions {
		messageFormatter?: MessageFormatter;
		placeholder?: string;
	}

	const props = withDefaults(defineProps<ChatProps>(), {
		messageFormatter: undefined,
		messageDecoder: undefined,
		messageEncoder: undefined,
		channelTopic: undefined,
		placeholder: 'Enter a message...',
	});

	defineSlots<{
		default?: (props: {
			entry: ReceivedChatMessage;
			index: number;
			hideName: boolean;
			hideTimestamp: boolean;
		}) => unknown;
		header?: () => unknown;
	}>();

	defineOptions({ name: 'LkChat' });

	let lastReadAt: number = 0;

	const list = useTemplateRef<HTMLUListElement>('list');
	const input = useTemplateRef<HTMLInputElement>('input');
	const { chatMessages, send, isSending } = useChat({
		options: {
			messageDecoder: props.messageDecoder,
			messageEncoder: props.messageEncoder,
			channelTopic: props.channelTopic,
		},
	});
	const layout = useMaybeLayoutContext();
	const styleAttrs = useStyleAttrs(props, () => ['lk-chat']);

	const draft = ref<string>('');

	function hideName(index: number): boolean {
		const previous = chatMessages.value[index - 1];
		const current = chatMessages.value[index];

		return previous !== undefined && current !== undefined && previous.from === current.from;
	}

	function hideTimestamp(index: number): boolean {
		const previous = chatMessages.value[index - 1];
		const current = chatMessages.value[index];

		if (previous === undefined || current === undefined || !hideName(index)) {
			return false;
		}

		return current.timestamp - previous.timestamp < 60_000;
	}

	async function handleSubmit(): Promise<void> {
		const message = draft.value.trim();

		if (message === '') {
			return;
		}

		await send(message);
		draft.value = '';
		await nextTick();
		input.value?.focus();
	}

	watch(
		chatMessages,
		async () => {
			await nextTick();

			if (list.value !== null) {
				list.value.scrollTop = list.value.scrollHeight;
			}
		},
		{ flush: 'post' },
	);

	watch(
		() => [chatMessages.value, layout?.value.widget.state.value.showChat] as const,
		([messages, showChat]) => {
			if (layout === undefined || messages.length === 0) {
				return;
			}

			const lastMessage = messages.at(-1);

			if (lastMessage === undefined) {
				return;
			}

			if (showChat === true) {
				lastReadAt = lastMessage.timestamp;

				return;
			}

			const unread = messages.filter((msg) => msg.timestamp > lastReadAt).length;
			const { widget } = layout.value;

			if (unread > 0 && widget.state.value.unreadMessages !== unread) {
				widget.dispatch({ msg: 'unread_msg', count: unread });
			}
		},
		{ immediate: true },
	);
</script>
