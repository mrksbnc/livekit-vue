import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import {
	computed,
	ref,
	toValue,
	watchEffect,
	type ComputedRef,
	type MaybeRefOrGetter,
	type Ref,
} from 'vue';

import { useVisualStableUpdate, type UseVisualStableUpdateProps } from './useVisualStableUpdate.ts';

export interface UsePaginationOptions {
	readonly customSortFunction?: UseVisualStableUpdateProps['customSortFunction'];
	readonly initialPage?: number;
}

export type PaginationDirection = (typeof PAGINATION_DIRECTION)[keyof typeof PAGINATION_DIRECTION];

export interface UsePagination {
	readonly totalPageCount: Ref<number>;
	readonly firstItemIndex: Ref<number>;
	readonly lastItemIndex: Ref<number>;
	readonly tracks: ComputedRef<TrackReferenceOrPlaceholder[]>;
	readonly currentPage: Ref<number>;
	readonly nextPage: () => void;
	readonly prevPage: () => void;
	readonly setPage: (num: number) => void;
	readonly hasNextPage: ComputedRef<boolean>;
	readonly hasPrevPage: ComputedRef<boolean>;
	readonly totalItems: ComputedRef<number>;
}

export const PAGINATION_DIRECTION = {
	NEXT: 'next',
	PREVIOUS: 'previous',
} as const;

export function usePagination(
	itemPerPage: MaybeRefOrGetter<number>,
	trackReferences: MaybeRefOrGetter<TrackReferenceOrPlaceholder[]>,
	options: UsePaginationOptions = {},
): UsePagination {
	const perPage = computed<number>(() => {
		return Math.max(1, toValue(itemPerPage));
	});

	const currentPage = ref<number>(Math.max(1, options.initialPage ?? 1));

	const getTrackReferences = computed<TrackReferenceOrPlaceholder[]>(() => {
		return toValue(trackReferences);
	});

	const totalItems = computed<number>(() => {
		return getTrackReferences.value.length;
	});

	const totalPageCount = computed<number>(() => {
		return Math.max(Math.ceil(totalItems.value / perPage.value), 1);
	});

	const lastItemIndex = computed<number>(() => {
		return Math.min(currentPage.value * perPage.value, totalItems.value);
	});

	const firstItemIndex = computed<number>(() => {
		return Math.min((currentPage.value - 1) * perPage.value, totalItems.value);
	});

	const hasNextPage = computed<boolean>(() => {
		return currentPage.value < totalPageCount.value;
	});

	const hasPrevPage = computed<boolean>(() => {
		return currentPage.value > 1;
	});

	const { updatedTrackReferences } = useVisualStableUpdate({
		trackReferences: getTrackReferences,
		get maxItemsOnPage() {
			return perPage.value;
		},
		get visiblePage() {
			return currentPage.value;
		},
		get customSortFunction() {
			return options.customSortFunction;
		},
	});

	const tracksOnPage = computed<TrackReferenceOrPlaceholder[]>(() => {
		return updatedTrackReferences.value.slice(firstItemIndex.value, lastItemIndex.value);
	});

	watchEffect(() => {
		const maxPage = totalPageCount.value;

		if (currentPage.value > maxPage) {
			currentPage.value = maxPage;
		} else if (currentPage.value < 1) {
			currentPage.value = 1;
		}
	});

	function nextPage(): void {
		if (hasNextPage.value) {
			currentPage.value += 1;
		}
	}

	function prevPage(): void {
		if (hasPrevPage.value) {
			currentPage.value -= 1;
		}
	}

	function setPage(num: number): void {
		currentPage.value = Math.min(Math.max(1, num), totalPageCount.value);
	}

	const result: UsePagination = {
		totalPageCount,
		nextPage,
		prevPage,
		setPage,
		firstItemIndex,
		lastItemIndex,
		tracks: tracksOnPage,
		currentPage,
		hasNextPage,
		hasPrevPage,
		totalItems,
	};

	return result;
}
