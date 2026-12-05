import {
	selectGridLayout,
	type GridLayoutDefinition,
	type GridLayoutInfo,
} from '@livekit/components-core';
import { useElementSize } from '@vueuse/core';
import {
	computed,
	toValue,
	watchEffect,
	type ComputedRef,
	type MaybeRefOrGetter,
	type Ref,
} from 'vue';

import { selectGrid, selectLastPageColumns } from '#/utils/grid.utils.ts';

const DEFAULT_MAX_TILES = 25;

export interface UseGridLayoutProps {
	readonly trackCount: MaybeRefOrGetter<number>;
	/** The most tiles on a page. Default: 25, or the size of the largest layout of `layouts`. */
	readonly maxTiles?: MaybeRefOrGetter<number | undefined>;
	/** How many tiles the current page shows, to size the columns and rows for it. */
	readonly pageTileCount?: MaybeRefOrGetter<number | undefined>;
	/** The layouts to choose from. Without them, the size of the element sets the grid. */
	readonly layouts?: GridLayoutDefinition[];
	readonly gridElement: MaybeRefOrGetter<HTMLElement | null | undefined>;
}

export interface UseGridLayout {
	readonly layout: ComputedRef<GridLayoutInfo>;
	readonly containerWidth: Ref<number>;
	readonly containerHeight: Ref<number>;
}

export function useGridLayout(props: UseGridLayoutProps): UseGridLayout {
	// The border box, because the padding changes with the pagination.
	const { width, height } = useElementSize(props.gridElement, undefined, { box: 'border-box' });

	const trackCount = computed<number>(() => toValue(props.trackCount));

	const layout = computed<GridLayoutInfo>(() => {
		const { layouts } = props;
		const maxTiles = toValue(props.maxTiles);

		if (layouts !== undefined) {
			const count = Math.min(trackCount.value, maxTiles ?? Infinity);

			return selectGridLayout(layouts, count, width.value, height.value);
		}

		return selectGrid({
			count: trackCount.value,
			maxTiles: maxTiles ?? DEFAULT_MAX_TILES,
			width: width.value,
			height: height.value,
		});
	});

	const pageTileCount = computed<number>(() => {
		return toValue(props.pageTileCount) ?? Math.min(trackCount.value, layout.value.maxTiles);
	});

	const pageColumns = computed<number>(() => {
		const count = pageTileCount.value;

		if (count >= Math.min(trackCount.value, layout.value.maxTiles)) {
			return layout.value.columns;
		}

		const size = { width: width.value, height: height.value };

		return props.layouts === undefined
			? selectLastPageColumns({ count, ...size }, layout.value)
			: selectGridLayout(props.layouts, count, size.width, size.height).columns;
	});

	const pageRows = computed<number>(() => {
		return Math.max(1, Math.ceil(pageTileCount.value / pageColumns.value));
	});

	watchEffect(() => {
		const element = toValue(props.gridElement);

		if (element !== null && element !== undefined) {
			element.style.setProperty('--vlk-col-count', pageColumns.value.toString());
			element.style.setProperty('--vlk-row-count', pageRows.value.toString());
			element.dataset.lkColumns = pageColumns.value.toString();
		}
	});

	const gridLayout: UseGridLayout = {
		layout,
		containerWidth: width,
		containerHeight: height,
	};

	return gridLayout;
}
