<template>
	<button
		type="button"
		v-bind="styleAttrs"
		:aria-pressed="isVisible"
		:data-lk-unread-msgs="unreadLabel"
		@click="toggle"
	>
		<slot
			:is-visible="isVisible"
			:unread-count="unreadCount"
		/>
	</button>
</template>

<script setup lang="ts">
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useChatToggle } from '#/composables/useChatToggle.ts';

	export type ChatToggleProps = LkStyleProps;

	const props = defineProps<ChatToggleProps>();

	defineSlots<{ default?: (props: { isVisible: boolean; unreadCount: number }) => unknown }>();

	const { isVisible, unreadCount, toggle } = useChatToggle();
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-chat-toggle']);

	const unreadLabel = computed<string>(() => {
		return unreadCount.value > 9 ? '9+' : String(unreadCount.value);
	});
</script>
