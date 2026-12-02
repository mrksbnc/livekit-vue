<script setup lang="ts">
	import type { PinState, WidgetState } from '@livekit/components-core';
	import { watch } from 'vue';

	import { useProvideLayoutContext, type LayoutContext } from '@/context/layout.context';

	export type LayoutContextProviderProps = {
		/** A layout context to share. Defaults to a new one. */
		value?: LayoutContext;
	};

	const props = withDefaults(defineProps<LayoutContextProviderProps>(), { value: undefined });

	const emit = defineEmits<{
		pinChange: [state: PinState];
		widgetChange: [state: WidgetState];
	}>();

	defineSlots<{ default?: (props: { layout: LayoutContext }) => unknown }>();

	const context = useProvideLayoutContext(props.value);
	watch(
		() => props.value,
		(value) => {
			if (value) context.value = value;
		},
	);

	watch(
		() => context.value.pin.state.value,
		(state) => emit('pinChange', state),
	);
	watch(
		() => context.value.widget.state.value,
		(state) => emit('widgetChange', state),
	);
</script>

<template>
	<slot :layout="context" />
</template>
