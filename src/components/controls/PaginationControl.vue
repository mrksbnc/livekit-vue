<script setup lang="ts">
	import { createInteractingObservable } from '@livekit/components-core';
	import { shallowRef, toValue, watchEffect, type MaybeRefOrGetter } from 'vue';

	import ChevronIcon from '@/components/icons/ChevronIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';

	export type PaginationControlProps = LkStyleProps & {
		totalPageCount: number;
		/** The current page, counted from 1. */
		currentPage: number;
		/** The element that holds the pages. The control shows while the user interacts with it. */
		pagesContainer?: MaybeRefOrGetter<HTMLElement | null | undefined>;
	};

	const props = withDefaults(defineProps<PaginationControlProps>(), { pagesContainer: undefined });

	const emit = defineEmits<{ next: []; prev: [] }>();

	const interactive = shallowRef<boolean>(false);

	watchEffect((onCleanup) => {
		const element = toValue(props.pagesContainer);
		if (!element) return;
		const subscription = createInteractingObservable(element, 2000).subscribe((value) => {
			interactive.value = value;
		});
		onCleanup(() => subscription.unsubscribe());
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-pagination-control']);
</script>

<template>
	<div
		v-bind="styleAttrs"
		:data-lk-user-interaction="interactive"
	>
		<button
			type="button"
			class="lk-button"
			aria-label="Previous page"
			@click="emit('prev')"
		>
			<ChevronIcon />
		</button>
		<span class="lk-pagination-count">{{ `${currentPage} of ${totalPageCount}` }}</span>
		<button
			type="button"
			class="lk-button"
			aria-label="Next page"
			@click="emit('next')"
		>
			<ChevronIcon />
		</button>
	</div>
</template>
