import {
	GRID_LAYOUTS,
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

export interface UseGridLayoutProps {
	readonly trackCount: MaybeRefOrGetter<number>;
	/** How many tiles the current page shows, to size the columns and rows for it. */
	readonly pageTileCount?: MaybeRefOrGetter<number | undefined>;
	readonly layouts?: GridLayoutDefinition[];
	readonly gridElement: MaybeRefOrGetter<HTMLElement | null | undefined>;
}

export interface UseGridLayout {
	readonly layout: ComputedRef<GridLayoutInfo>;
	readonly containerWidth: Ref<number>;
	readonly containerHeight: Ref<number>;
}

export function useGridLayout(props: UseGridLayoutProps): UseGridLayout {
	const { width, height } = useElementSize(props.gridElement);

	const gridLayouts = computed<GridLayoutDefinition[]>(() => {
		return props.layouts ?? GRID_LAYOUTS;
	});

	function select(tileCount: number): GridLayoutInfo {
		return selectGridLayout(gridLayouts.value, tileCount, width.value, height.value);
	}

	const layout = computed<GridLayoutInfo>(() => {
		return select(toValue(props.trackCount));
	});

	const pageTileCount = computed<number>(() => {
		return (
			toValue(props.pageTileCount) ?? Math.min(toValue(props.trackCount), layout.value.maxTiles)
		);
	});

	const pageColumns = computed<number>(() => select(pageTileCount.value).columns);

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
