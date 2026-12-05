<template>
	<div v-bind="styleAttrs">
		<div class="lk-chat-header">
			<slot name="header">{{ t('chat.title') }}</slot>
			<ChatToggle
				v-if="layout !== undefined"
				class="lk-close-button"
				:aria-label="t('chat.close')"
			>
				<ChatCloseIcon />
			</ChatToggle>
		</div>
		<ul
			v-if="chatMessages.length > 0"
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
		<div
			v-else
			class="lk-chat-empty"
		>
			<slot name="empty">
				<span class="lk-chat-empty-icon">
					<svg
						class="lk-icon"
						aria-hidden="true"
						focusable="false"
						viewBox="0 0 24 24"
						width="24"
						height="24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path
							d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4z"
						/>
						<path d="M8 8.5h8M8 12h5" />
					</svg>
				</span>
				<p class="lk-chat-empty-title">{{ t('chat.empty') }}</p>
				<p class="lk-chat-empty-hint">{{ t('chat.emptyHint') }}</p>
			</slot>
		</div>
		<form
			ref="form"
			class="lk-chat-form"
			@submit.prevent="handleSubmit"
		>
			<textarea
				ref="input"
				v-model="draft"
				class="lk-form-control lk-chat-form-input"
				rows="1"
				:aria-label="t('chat.message')"
				:placeholder="placeholder ?? t('chat.placeholder')"
				:disabled="isSending"
				@keydown="onKeydown"
				@keyup.stop
				@input.stop
			/>
			<button
				type="submit"
				class="lk-button lk-chat-form-button"
				:aria-label="t('chat.send')"
				:title="t('chat.send')"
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

	import type { MessageFormatter } from '#/components/chat/chat.utils.ts';
	import ChatEntry from '#/components/chat/ChatEntry.vue';
	import ChatToggle from '#/components/controls/ChatToggle.vue';
	import ChatCloseIcon from '#/components/icons/ChatCloseIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import {
		isExternalChatMessage,
		useChat,
		type ExternalChatMessage,
		type ExternalChatMessageInput,
	} from '#/composables/useChat.ts';
	import { useMaybeLayoutContext } from '#/context/layout.context.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface ChatProps extends LkStyleProps, ChatOptions {
		messageFormatter?: MessageFormatter;
		/** The placeholder of the input. Default: the text of `chat.placeholder`. */
		placeholder?: string;
		/** Messages from outside the room, such as a Slack channel, shown among the others by time. */
		externalMessages?: readonly ExternalChatMessage[];
		/**
		 * Sends what you type to the room. With `false` the chat only emits `send`, for an app that
		 * delivers the message itself and adds it back with `externalMessages` or `addMessage`.
		 */
		sendToRoom?: boolean;
	}

	export interface ChatExposed {
		/** Adds a message from outside the room. Only this chat shows it. */
		addMessage: (message: ExternalChatMessageInput) => ExternalChatMessage;
	}

	const props = withDefaults(defineProps<ChatProps>(), {
		messageFormatter: undefined,
		messageDecoder: undefined,
		messageEncoder: undefined,
		channelTopic: undefined,
		placeholder: undefined,
		externalMessages: undefined,
		sendToRoom: true,
	});

	defineSlots<{
		default?: (props: {
			entry: ReceivedChatMessage;
			index: number;
			hideName: boolean;
			hideTimestamp: boolean;
		}) => unknown;
		header?: () => unknown;
		empty?: () => unknown;
	}>();

	const emit = defineEmits<{
		/** You sent a message. With `sendToRoom` it fires after the room received it. */
		send: [message: string];
		sendError: [error: unknown];
	}>();

	defineOptions({ name: 'LkChat' });

	let lastReadAt: number = 0;

	const list = useTemplateRef<HTMLUListElement>('list');
	const input = useTemplateRef<HTMLTextAreaElement>('input');
	const form = useTemplateRef<HTMLFormElement>('form');
	const { chatMessages, send, isSending, addMessage } = useChat({
		options: {
			messageDecoder: props.messageDecoder,
			messageEncoder: props.messageEncoder,
			channelTopic: props.channelTopic,
		},
		externalMessages: () => props.externalMessages,
	});
	const layout = useMaybeLayoutContext();
	const styleAttrs = useStyleAttrs(props, () => ['lk-chat']);
	const { t } = useMessages();

	const draft = ref<string>('');

	function authorKey(entry: ReceivedChatMessage): unknown {
		if (isExternalChatMessage(entry)) {
			return `${entry.source ?? ''}:${entry.author.identity ?? entry.author.name}`;
		}

		return entry.from;
	}

	function hideName(index: number): boolean {
		const previous = chatMessages.value[index - 1];
		const current = chatMessages.value[index];

		return (
			previous !== undefined && current !== undefined && authorKey(previous) === authorKey(current)
		);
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

		if (props.sendToRoom) {
			try {
				await send(message);
			} catch (error) {
				emit('sendError', error);
				return;
			}
		}

		emit('send', message);
		draft.value = '';
		await nextTick();
		input.value?.focus();
	}

	function onKeydown(event: KeyboardEvent): void {
		event.stopPropagation();

		if (event.key !== 'Enter' || event.shiftKey || event.isComposing) {
			return;
		}

		event.preventDefault();
		form.value?.requestSubmit();
	}

	function fitDraft(): void {
		const element = input.value;

		if (element === null) {
			return;
		}

		element.style.blockSize = 'auto';
		element.style.blockSize = `${element.scrollHeight + element.offsetHeight - element.clientHeight}px`;
		element.style.overflowY = element.scrollHeight > element.clientHeight ? 'auto' : 'hidden';
	}

	watch(draft, fitDraft, { flush: 'post' });

	const exposed: ChatExposed = {
		addMessage: (message) => addMessage(message),
	};

	defineExpose(exposed);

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
