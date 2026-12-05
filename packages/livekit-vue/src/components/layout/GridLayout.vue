<template>
	<div
		ref="grid"
		v-bind="styleAttrs"
		:data-lk-pagination="totalPageCount > 1"
	>
		<TrackLoop :tracks="tracks">
			<template #default="{ trackRef }">
				<slot :track-ref="trackRef">
					<ParticipantTile />
				</slot>
			</template>
		</TrackLoop>
		<template v-if="totalPageCount > 1">
			<PaginationIndicator
				:total-page-count="totalPageCount"
				:current-page="currentPage"
			/>
			<PaginationControl
				:total-page-count="totalPageCount"
				:current-page="currentPage"
				:prev-count="firstItemIndex"
				:next-count="totalItems - lastItemIndex"
				@next="nextPage"
				@prev="prevPage"
			/>
		</template>
	</div>
</template>

<script setup lang="ts">
	import type { GridLayoutDefinition, TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { computed, useTemplateRef, watch } from 'vue';

	import PaginationControl from '#/components/controls/PaginationControl.vue';
	import PaginationIndicator from '#/components/controls/PaginationIndicator.vue';
	import ParticipantTile from '#/components/participant/ParticipantTile.vue';
	import TrackLoop from '#/components/room/TrackLoop.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useGridLayout } from '#/composables/useGridLayout.ts';
	import { usePagination } from '#/composables/usePagination.ts';
	import { useSwipe } from '#/composables/useSwipe.ts';
	import { useProvideFeatureContext } from '#/context/feature.context.ts';

	export interface GridLayoutProps extends LkStyleProps {
		tracks: TrackReferenceOrPlaceholder[];
		layouts?: GridLayoutDefinition[];
		/**
		 * The most tiles on a page. A page shows fewer when they would be flat or tiny. Default: 9, or
		 * the size of the largest layout when `layouts` is set.
		 */
		maxTilesPerPage?: number;
		/** Orders the tracks. Default: `sortTrackReferences` of `@livekit/components-core`. */
		customSortFunction?: (tracks: TrackReferenceOrPlaceholder[]) => TrackReferenceOrPlaceholder[];
		manageSubscription?: boolean;
	}

	const DEFAULT_MAX_TILES_PER_PAGE = 9;

	const props = withDefaults(defineProps<GridLayoutProps>(), {
		layouts: undefined,
		maxTilesPerPage: undefined,
		customSortFunction: undefined,
		manageSubscription: false,
	});

	defineSlots<{
		default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown;
	}>();

	/** The page that the grid shows, from 1. A speaker who moves to the first page does not change it. */
	const page = defineModel<number>('page', { default: 1 });

	const grid = useTemplateRef<HTMLDivElement>('grid');

	const maxTiles = computed<number>(() => {
		const fallback = props.layouts === undefined ? DEFAULT_MAX_TILES_PER_PAGE : Infinity;

		return Math.max(1, Math.floor(props.maxTilesPerPage ?? fallback));
	});

	const { layout } = useGridLayout({
		gridElement: grid,
		trackCount: () => props.tracks.length,
		maxTiles,
		pageTileCount: () => lastItemIndex.value - firstItemIndex.value,
		get layouts() {
			return props.layouts;
		},
	});
	const {
		tracks,
		totalPageCount,
		totalItems,
		firstItemIndex,
		lastItemIndex,
		currentPage,
		nextPage,
		prevPage,
		setPage,
	} = usePagination(
		() => Math.min(layout.value.maxTiles, maxTiles.value),
		() => props.tracks,
		{
			initialPage: page.value,
			get customSortFunction() {
				return props.customSortFunction;
			},
		},
	);

	useSwipe({ element: grid, options: { onLeftSwipe: nextPage, onRightSwipe: prevPage } });
	const features = useProvideFeatureContext({ autoSubscription: props.manageSubscription });
	const styleAttrs = useStyleAttrs(props, () => ['lk-grid-layout']);

	watch(currentPage, (current) => {
		page.value = current;
	});

	watch(page, (next) => {
		if (next !== currentPage.value) {
			setPage(next);
		}
	});

	watch(
		() => props.manageSubscription,
		(autoSubscription) => {
			features.value = { autoSubscription };
		},
	);
</script>
