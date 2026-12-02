<script setup lang="ts">
	import type { ReceivedChatMessage } from '@livekit/components-core';
	import { computed, shallowRef, watch, type VNodeChild } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';

	import type { MessageFormatter } from './chat.utils';
	import RenderNode from './RenderNode';

	export type ChatEntryProps = LkStyleProps & {
		/** The message to show. */
		entry: ReceivedChatMessage;
		/** Hides the sender, such as for consecutive messages from the same participant. */
		hideName?: boolean;
		/** Hides the time the message was sent. */
		hideTimestamp?: boolean;
		/** Formats the message body, such as `formatChatMessageLinks`. */
		messageFormatter?: MessageFormatter;
	};

	const props = withDefaults(defineProps<ChatEntryProps>(), {
		hideName: false,
		hideTimestamp: false,
		messageFormatter: undefined,
	});

	const locale = typeof navigator !== 'undefined' ? navigator.language : 'en-US';

	const body = computed<VNodeChild>(() =>
		props.messageFormatter ? props.messageFormatter(props.entry.message) : props.entry.message,
	);
	const hasBeenEdited = computed<boolean>(() => !!props.entry.editTimestamp);
	const time = computed<Date>(() => new Date(props.entry.timestamp));
	const name = computed<string | undefined>(
		() => props.entry.from?.name || props.entry.from?.identity,
	);

	type ImageAttachment = { name: string; url: string };

	// Object URLs hold their file in memory until revoked, so each set is revoked when the files
	// change or the entry unmounts.
	const images = shallowRef<ImageAttachment[]>([]);
	watch(
		() => props.entry.attachedFiles,
		(files, _previous, onCleanup) => {
			const created = (files ?? [])
				.filter((file) => file.type.startsWith('image/'))
				.map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));
			images.value = created;
			onCleanup(() => created.forEach((image) => URL.revokeObjectURL(image.url)));
		},
		{ immediate: true },
	);

	const styleAttrs = useStyleAttrs(props, () => ['lk-chat-entry']);
</script>

<template>
	<li
		v-bind="styleAttrs"
		:title="time.toLocaleTimeString(locale, { timeStyle: 'full' })"
		:data-lk-message-origin="entry.from?.isLocal ? 'local' : 'remote'"
	>
		<span
			v-if="!hideTimestamp || !hideName || hasBeenEdited"
			class="lk-meta-data"
		>
			<strong
				v-if="!hideName"
				class="lk-participant-name"
				>{{ name }}</strong
			>
			<span
				v-if="!hideTimestamp || hasBeenEdited"
				class="lk-timestamp"
			>
				<template v-if="hasBeenEdited">edited </template>
				{{ time.toLocaleTimeString(locale, { timeStyle: 'short' }) }}
			</span>
		</span>
		<span class="lk-message-body"><RenderNode :node="body" /></span>
		<span
			v-if="images.length"
			class="lk-message-attachments"
		>
			<img
				v-for="image in images"
				:key="image.url"
				:src="image.url"
				:alt="image.name"
			/>
		</span>
	</li>
</template>
