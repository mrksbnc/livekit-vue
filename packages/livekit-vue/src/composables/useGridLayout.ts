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

	const layout = computed<GridLayoutInfo>(() => {
		return selectGridLayout(
			gridLayouts.value,
			toValue(props.trackCount),
			width.value,
			height.value,
		);
	});

	watchEffect(() => {
		const element = toValue(props.gridElement);

		if (element !== null && element !== undefined) {
			element.style.setProperty('--vlk-col-count', layout.value.columns.toString());
			element.style.setProperty('--vlk-row-count', layout.value.rows.toString());
		}
	});

	const gridLayout: UseGridLayout = {
		layout,
		containerWidth: width,
		containerHeight: height,
	};

	return gridLayout;
}
