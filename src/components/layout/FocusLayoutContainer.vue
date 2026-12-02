<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';

	export type FocusLayoutContainerProps = LkStyleProps;

	const props = defineProps<FocusLayoutContainerProps>();

	defineSlots<{ default?: () => unknown }>();

	const styleAttrs = useStyleAttrs(props, () => ['lk-focus-layout']);
</script>

<template>
	<div v-bind="styleAttrs">
		<slot />
	</div>
</template>
