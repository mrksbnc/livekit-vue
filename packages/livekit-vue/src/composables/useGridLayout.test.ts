import * as coreModule from '@livekit/components-core';
import * as vueUseCore from '@vueuse/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref, shallowRef } from 'vue';

import { useGridLayout } from '#/composables/useGridLayout.ts';

vi.mock('@livekit/components-core', () => ({
	selectGridLayout: vi.fn(),
}));

vi.mock('@vueuse/core', () => ({
	useElementSize: vi.fn(),
}));

describe('useGridLayout', () => {
	const mockGridElement = {
		style: {
			setProperty: vi.fn(),
		},
		dataset: {},
	} as unknown as HTMLDivElement;

	const mockLayoutResult: coreModule.GridLayoutInfo = {
		name: 'mock-layout',
		columns: 2,
		rows: 2,
		minWidth: 800,
		minHeight: 600,
		maxTiles: 4,
	};

	const customLayouts: coreModule.GridLayoutDefinition[] = [
		{ columns: 1, rows: 1 },
		{ columns: 2, rows: 2 },
	];

	const width = shallowRef(800);
	const height = shallowRef(600);

	beforeEach(() => {
		vi.clearAllMocks();
		width.value = 800;
		height.value = 600;

		vi.spyOn(vueUseCore, 'useElementSize').mockReturnValue({ width, height, stop: vi.fn() });
		vi.spyOn(coreModule, 'selectGridLayout').mockReturnValue(mockLayoutResult);
	});

	it('should initialize with the size of the border box', () => {
		const gridElement = ref(mockGridElement);

		useGridLayout({ trackCount: 4, gridElement });

		expect(vueUseCore.useElementSize).toHaveBeenCalledWith(gridElement, undefined, {
			box: 'border-box',
		});
		expect(coreModule.selectGridLayout).not.toHaveBeenCalled();
	});

	it('should use custom layouts when provided', () => {
		const gridElement = ref(mockGridElement);

		const { layout } = useGridLayout({ trackCount: 4, gridElement, layouts: customLayouts });

		expect(layout.value).toBe(mockLayoutResult);
		expect(coreModule.selectGridLayout).toHaveBeenCalledWith(customLayouts, 4, 800, 600);
	});

	it('should select a custom layout for at most maxTiles tiles', () => {
		const gridElement = ref(mockGridElement);

		useGridLayout({ trackCount: 12, maxTiles: 3, gridElement, layouts: customLayouts });

		expect(coreModule.selectGridLayout).toHaveBeenCalledWith(customLayouts, 3, 800, 600);
	});

	it('should return layout and container dimensions', () => {
		const gridElement = ref(mockGridElement);

		const result = useGridLayout({ trackCount: 4, gridElement });

		expect(result.layout.value).toMatchObject({ name: '2x2', columns: 2, rows: 2, maxTiles: 4 });
		expect(result.containerWidth.value).toBe(800);
		expect(result.containerHeight.value).toBe(600);
	});

	it('should update the layout when trackCount, maxTiles or the size changes', () => {
		const gridElement = ref(mockGridElement);
		const trackCount = ref(4);
		const maxTiles = ref(9);

		const { layout } = useGridLayout({ trackCount, maxTiles, gridElement });

		trackCount.value = 12;
		expect(layout.value).toMatchObject({ columns: 3, rows: 3 });

		maxTiles.value = 4;
		expect(layout.value).toMatchObject({ columns: 2, rows: 2 });

		width.value = 360;
		height.value = 544;
		maxTiles.value = 9;
		expect(layout.value).toMatchObject({ columns: 2, rows: 4 });
	});

	it('should show at most 25 tiles on a page without maxTiles', () => {
		width.value = 1920;
		height.value = 1200;

		const { layout } = useGridLayout({ trackCount: 60, gridElement: ref(mockGridElement) });

		expect(layout.value).toMatchObject({ columns: 5, rows: 5, maxTiles: 25 });
	});

	it('should size the columns for the tiles of the current page', () => {
		const gridElement = ref(mockGridElement);

		useGridLayout({ trackCount: 10, maxTiles: 9, pageTileCount: 1, gridElement });

		expect(mockGridElement.style.setProperty).toHaveBeenCalledWith('--vlk-col-count', '1');
		expect(mockGridElement.style.setProperty).toHaveBeenCalledWith('--vlk-row-count', '1');
	});

	it('should set CSS variables on the grid element', () => {
		const gridElement = ref(mockGridElement);

		useGridLayout({
			trackCount: 4,
			gridElement,
		});

		expect(mockGridElement.style.setProperty).toHaveBeenCalledWith('--vlk-col-count', '2');
		expect(mockGridElement.style.setProperty).toHaveBeenCalledWith('--vlk-row-count', '2');
		expect(mockGridElement.dataset.lkColumns).toBe('2');
	});

	it('should not set CSS variables when grid element is undefined', () => {
		const gridElement = ref(null as unknown as HTMLDivElement);

		useGridLayout({
			trackCount: 4,
			gridElement,
		});

		expect(mockGridElement.style.setProperty).not.toHaveBeenCalled();
	});
});
