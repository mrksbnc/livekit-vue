<template>
	<div
		v-bind="styleAttrs"
		role="status"
		aria-live="polite"
	>
		<slot />
	</div>
</template>

<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';

	export type ToastProps = LkStyleProps;

	const props = defineProps<ToastProps>();

	defineSlots<{ default?: () => unknown }>();

	defineOptions({ name: 'LkToast' });

	const styleAttrs = useStyleAttrs(props, () => ['lk-toast']);
</script>
