<template>
	<div v-bind="styleAttrs">
		<span
			v-for="page in totalPageCount"
			:key="page"
			:data-lk-active="page === currentPage ? true : undefined"
		/>
	</div>
</template>

<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';

	export interface PaginationIndicatorProps extends LkStyleProps {
		totalPageCount: number;
		currentPage: number;
	}

	const props = defineProps<PaginationIndicatorProps>();

	const styleAttrs = useStyleAttrs(props, () => ['lk-pagination-indicator']);
</script>
