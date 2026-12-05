<template>
	<button
		type="button"
		v-bind="styleAttrs"
		:aria-pressed="isVisible"
		@click="toggle"
	>
		<slot :is-visible="isVisible" />
	</button>
</template>

<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useSettingsToggle } from '#/composables/useSettingsToggle.ts';

	export type SettingsMenuToggleProps = LkStyleProps;

	const props = defineProps<SettingsMenuToggleProps>();

	defineSlots<{ default?: (props: { isVisible: boolean }) => unknown }>();

	const { isVisible, toggle } = useSettingsToggle();
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-settings-toggle']);
</script>
