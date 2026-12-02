<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';

	export type ToastProps = LkStyleProps;

	defineOptions({ name: 'LkToast' });

	const props = defineProps<ToastProps>();

	defineSlots<{ default?: () => unknown }>();

	const styleAttrs = useStyleAttrs(props, () => ['lk-toast']);
</script>

<template>
	<div
		v-bind="styleAttrs"
		role="status"
		aria-live="polite"
	>
		<slot />
	</div>
</template>
