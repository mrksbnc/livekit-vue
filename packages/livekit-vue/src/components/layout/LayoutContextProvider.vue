<template>
	<slot :layout="context" />
</template>

<script setup lang="ts">
	import type { PinState, WidgetState } from '@livekit/components-core';
	import { watch } from 'vue';

	import { useProvideLayoutContext, type LayoutContext } from '#/context/layout.context.ts';

	export interface LayoutContextProviderProps {
		value?: LayoutContext;
	}

	const props = withDefaults(defineProps<LayoutContextProviderProps>(), { value: undefined });

	const emits = defineEmits<{
		pinChange: [state: PinState];
		widgetChange: [state: WidgetState];
	}>();

	defineSlots<{ default?: (props: { layout: LayoutContext }) => unknown }>();

	const context = useProvideLayoutContext(props.value);

	watch(
		() => props.value,
		(value) => {
			if (value !== undefined) {
				context.value = value;
			}
		},
	);

	watch(
		() => context.value.pin.state.value,
		(state) => emits('pinChange', state),
	);

	watch(
		() => context.value.widget.state.value,
		(state) => emits('widgetChange', state),
	);
</script>
