<template>
	<div
		v-bind="styleAttrs"
		:data-lk-user-interaction="interactive"
	>
		<button
			type="button"
			class="lk-button"
			aria-label="Previous page"
			@click="emits('prev')"
		>
			<ChevronIcon />
		</button>
		<span class="lk-pagination-count">{{ `${currentPage} of ${totalPageCount}` }}</span>
		<button
			type="button"
			class="lk-button"
			aria-label="Next page"
			@click="emits('next')"
		>
			<ChevronIcon />
		</button>
	</div>
</template>

<script setup lang="ts">
	import { createInteractingObservable } from '@livekit/components-core';
	import { shallowRef, toValue, watchEffect, type MaybeRefOrGetter } from 'vue';

	import ChevronIcon from '@/components/icons/ChevronIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';

	export interface PaginationControlProps extends LkStyleProps {
		totalPageCount: number;
		currentPage: number;
		pagesContainer?: MaybeRefOrGetter<HTMLElement | null | undefined>;
	}

	const props = withDefaults(defineProps<PaginationControlProps>(), { pagesContainer: undefined });

	const emits = defineEmits<{ next: []; prev: [] }>();

	const styleAttrs = useStyleAttrs(props, () => ['lk-pagination-control']);

	const interactive = shallowRef<boolean>(false);

	watchEffect((onCleanup) => {
		const element = toValue(props.pagesContainer);

		if (element === null || element === undefined) {
			return;
		}

		const subscription = createInteractingObservable(element, 2000).subscribe((value) => {
			interactive.value = value;
		});

		onCleanup(() => subscription.unsubscribe());
	});
</script>
