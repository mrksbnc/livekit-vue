<template>
	<div v-bind="styleAttrs">
		<button
			v-if="currentPage > 1"
			ref="prevButton"
			type="button"
			class="lk-pagination-button lk-pagination-prev"
			:aria-label="`Previous page, ${prevText}`"
			@click="onPrev"
		>
			<ChevronIcon />
			<span>{{ prevText }}</span>
		</button>
		<button
			v-if="currentPage < totalPageCount"
			ref="nextButton"
			type="button"
			class="lk-pagination-button lk-pagination-next"
			:aria-label="`Next page, ${nextText}`"
			@click="onNext"
		>
			<span>{{ nextText }}</span>
			<ChevronIcon />
		</button>
	</div>
</template>

<script setup lang="ts">
	import { computed, nextTick, useTemplateRef, type MaybeRefOrGetter } from 'vue';

	import ChevronIcon from '@/components/icons/ChevronIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';

	export interface PaginationControlProps extends LkStyleProps {
		totalPageCount: number;
		currentPage: number;
		/** How many tiles are on the pages before the current one. */
		prevCount?: number;
		/** How many tiles are on the pages after the current one. */
		nextCount?: number;
		/** The text of the buttons. */
		label?: string;
		/** @deprecated The control is always visible, so it has no effect. */
		pagesContainer?: MaybeRefOrGetter<HTMLElement | null | undefined>;
	}

	const props = withDefaults(defineProps<PaginationControlProps>(), {
		prevCount: undefined,
		nextCount: undefined,
		label: 'Other participants',
		pagesContainer: undefined,
	});

	const emits = defineEmits<{ next: []; prev: [] }>();

	const styleAttrs = useStyleAttrs(props, () => ['lk-pagination-control']);

	const prevButton = useTemplateRef<HTMLButtonElement>('prevButton');
	const nextButton = useTemplateRef<HTMLButtonElement>('nextButton');

	const prevText = computed<string>(() => withCount(props.prevCount));
	const nextText = computed<string>(() => withCount(props.nextCount));

	function withCount(count: number | undefined): string {
		return count === undefined ? props.label : `${props.label} (${count})`;
	}

	// The first page has no previous button and the last one no next button. The focus then moves to
	// the button that is left, so the keyboard does not start over at the top of the page.
	async function onPrev(): Promise<void> {
		emits('prev');
		await nextTick();

		if (prevButton.value === null) {
			nextButton.value?.focus();
		}
	}

	async function onNext(): Promise<void> {
		emits('next');
		await nextTick();

		if (nextButton.value === null) {
			prevButton.value?.focus();
		}
	}
</script>
