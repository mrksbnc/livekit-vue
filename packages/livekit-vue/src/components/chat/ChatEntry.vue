<template>
	<li
		v-bind="styleAttrs"
		:title="time.toLocaleTimeString(locale, { timeStyle: 'full' })"
		:data-lk-message-origin="origin"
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
				v-if="!hideName && source !== undefined"
				class="lk-chat-entry-source"
				>{{ source }}</span
			>
			<span
				v-if="!hideTimestamp || hasBeenEdited"
				class="lk-timestamp"
			>
				<template v-if="hasBeenEdited">{{ t('chat.edited') }} </template>
				{{ time.toLocaleTimeString(locale, { timeStyle: 'short' }) }}
			</span>
		</span>
		<span class="lk-message-body"><RenderNode :node="body" /></span>
		<span
			v-if="images.length > 0"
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

<script setup lang="ts">
	import type { ReceivedChatMessage } from '@livekit/components-core';
	import { computed, shallowRef, watch, type VNodeChild } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { isExternalChatMessage } from '#/composables/useChat.ts';
	import { useMessages } from '#/context/messages.context.ts';

	import type { MessageFormatter } from './chat.utils.ts';
	import { RenderNode } from './render-node.ts';

	export interface ChatEntryProps extends LkStyleProps {
		entry: ReceivedChatMessage;
		hideName?: boolean;
		hideTimestamp?: boolean;
		messageFormatter?: MessageFormatter;
	}

	interface ImageAttachment {
		readonly name: string;
		readonly url: string;
	}

	const props = withDefaults(defineProps<ChatEntryProps>(), {
		hideName: false,
		hideTimestamp: false,
		messageFormatter: undefined,
	});

	// Without a locale, the browser formats the time in its own language.
	const { t, locale } = useMessages();

	const styleAttrs = useStyleAttrs(props, () => ['lk-chat-entry']);

	const images = shallowRef<ImageAttachment[]>([]);

	const body = computed<VNodeChild>(() => {
		return props.messageFormatter === undefined
			? props.entry.message
			: props.messageFormatter(props.entry.message);
	});

	const hasBeenEdited = computed<boolean>(() => {
		return props.entry.editTimestamp !== undefined;
	});

	const time = computed<Date>(() => {
		return new Date(props.entry.timestamp);
	});

	const origin = computed<'local' | 'remote' | 'external'>(() => {
		if (isExternalChatMessage(props.entry)) {
			return 'external';
		}

		return props.entry.from?.isLocal === true ? 'local' : 'remote';
	});

	const source = computed<string | undefined>(() => {
		return isExternalChatMessage(props.entry) ? props.entry.source : undefined;
	});

	const name = computed<string | undefined>(() => {
		if (isExternalChatMessage(props.entry)) {
			return props.entry.author.name;
		}

		const participantName = props.entry.from?.name;

		if (participantName !== undefined && participantName !== '') {
			return participantName;
		}

		return props.entry.from?.identity;
	});

	watch(
		() => props.entry.attachedFiles,
		(files, _previous, onCleanup) => {
			const created = (files ?? [])
				.filter((file) => file.type.startsWith('image/'))
				.map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));

			images.value = created;

			onCleanup(() => {
				for (const image of created) {
					URL.revokeObjectURL(image.url);
				}
			});
		},
		{ immediate: true },
	);
</script>
