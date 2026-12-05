<template>
	<slot />
</template>

<script setup lang="ts">
	import { useProvideMessagesContext } from '#/context/messages.context.ts';
	import type { LkMessages } from '#/i18n/messages.ts';

	export interface MessagesProviderProps {
		/** The texts to change, by key. A key that is not here keeps its text. */
		messages?: Partial<LkMessages>;
		/** The language for dates, times and plurals, as a BCP 47 tag such as `de-DE`. */
		locale?: string;
	}

	const props = withDefaults(defineProps<MessagesProviderProps>(), {
		messages: undefined,
		locale: undefined,
	});

	defineSlots<{ default?: () => unknown }>();

	useProvideMessagesContext(
		() => props.messages,
		() => props.locale,
	);
</script>
