<template>
	<button
		type="button"
		v-bind="styleAttrs"
		:disabled="buttonProps.disabled"
		@click="buttonProps.onClick"
	>
		<slot />
	</button>
</template>

<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useClearPinButton } from '#/composables/useClearPinButton.ts';

	export interface ClearPinButtonComponentProps extends LkStyleProps {
		disabled?: boolean;
	}

	const props = withDefaults(defineProps<ClearPinButtonComponentProps>(), { disabled: undefined });

	const emits = defineEmits<{ click: [] }>();

	defineSlots<{ default?: () => unknown }>();

	const { buttonProps } = useClearPinButton({
		get disabled() {
			return props.disabled;
		},
		onClick: () => emits('click'),
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-clear-pin-button']);
</script>
