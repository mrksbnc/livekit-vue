<template>
	<div
		ref="container"
		v-bind="styleAttrs"
		:data-lk-orientation="orientation"
	>
		<slot />
	</div>
</template>

<script setup lang="ts">
	import { useElementSize } from '@vueuse/core';
	import { computed, useTemplateRef } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';

	export type FocusLayoutContainerProps = LkStyleProps;

	const props = defineProps<FocusLayoutContainerProps>();

	defineSlots<{ default?: () => unknown }>();

	const MIN_HORIZONTAL_WIDTH = 480;

	const container = useTemplateRef<HTMLElement>('container');
	const { width, height } = useElementSize(container, undefined, { box: 'border-box' });
	const styleAttrs = useStyleAttrs(props, () => ['lk-focus-layout']);

	const orientation = computed<'horizontal' | 'vertical'>(() => {
		const isNarrow = width.value > 0 && width.value < MIN_HORIZONTAL_WIDTH;

		return isNarrow || height.value > width.value ? 'vertical' : 'horizontal';
	});
</script>
