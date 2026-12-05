import { describe, expect, it } from 'vitest';

import { selectGrid, selectLastPageColumns, type GridOptions } from '#/utils/grid.utils.ts';

interface Screen {
	readonly name: string;
	readonly width: number;
	readonly height: number;
}

const DESKTOP: Screen = { name: 'a desktop window', width: 1920, height: 984 };
const LAPTOP: Screen = { name: 'a laptop window', width: 1440, height: 804 };
const LOW: Screen = { name: 'a low window', width: 1440, height: 631 };
const ULTRAWIDE: Screen = { name: 'an ultrawide window', width: 3440, height: 1204 };
const TABLET: Screen = { name: 'a tablet', width: 768, height: 928 };
const PHONE: Screen = { name: 'a phone', width: 390, height: 748 };
const SMALL_PHONE: Screen = { name: 'a small phone', width: 320, height: 472 };
const PHONE_LANDSCAPE: Screen = { name: 'a phone in landscape', width: 844, height: 294 };

const SCREENS = [
	DESKTOP,
	LAPTOP,
	LOW,
	ULTRAWIDE,
	TABLET,
	PHONE,
	SMALL_PHONE,
	PHONE_LANDSCAPE,
] as const;

function name(screen: Screen, options: Partial<GridOptions> & Pick<GridOptions, 'count'>): string {
	return selectGrid({ maxTiles: 9, width: screen.width, height: screen.height, ...options }).name;
}

describe('selectGrid', () => {
	it.each([
		{ screen: DESKTOP, grids: ['1x1', '2x1', '2x2', '2x2', '3x2', '3x2', '3x3', '3x3', '3x3'] },
		{ screen: LAPTOP, grids: ['1x1', '2x1', '2x2', '2x2', '3x2', '3x2', '3x3', '3x3', '3x3'] },
		{ screen: LOW, grids: ['1x1', '2x1', '2x2', '2x2', '3x2', '3x2', '4x2', '4x2', '3x3'] },
		{ screen: PHONE, grids: ['1x1', '1x2', '1x3', '1x4', '2x3', '2x3', '2x4', '2x4', '2x5'] },
		{
			screen: PHONE_LANDSCAPE,
			grids: ['1x1', '2x1', '3x1', '3x2', '3x2', '3x2', '4x2', '4x2', '5x2'],
		},
	])('shows one to nine tiles on one page of $screen.name', ({ screen, grids }) => {
		expect(grids.map((_, i) => name(screen, { count: i + 1 }))).toEqual(grids);
	});

	it.each([
		{ screen: DESKTOP, grid: '3x3' },
		{ screen: LAPTOP, grid: '3x3' },
		{ screen: LOW, grid: '3x2' },
		{ screen: ULTRAWIDE, grid: '3x2' },
		{ screen: TABLET, grid: '2x4' },
		{ screen: PHONE, grid: '2x4' },
		{ screen: SMALL_PHONE, grid: '2x3' },
		{ screen: PHONE_LANDSCAPE, grid: '3x2' },
	])('selects a page of $grid for 37 tiles on $screen.name', ({ screen, grid }) => {
		expect(name(screen, { count: 37 })).toBe(grid);
	});

	it.each(SCREENS)('never selects flat or tiny tiles on $name', ({ width, height }) => {
		for (let count = 2; count <= 40; count++) {
			const { columns, rows, maxTiles } = selectGrid({ count, maxTiles: 9, width, height });
			const paginationHeight = count > maxTiles ? 40 : 0;
			const tileWidth = (width - 8 * (columns + 1)) / columns;
			const tileHeight = (height - paginationHeight - 8 * (rows + 1)) / rows;

			expect(tileWidth / tileHeight).toBeGreaterThan(0.6);
			expect(tileWidth / tileHeight).toBeLessThan(2.6);
			expect(tileWidth).toBeGreaterThanOrEqual(140);
			expect(tileHeight).toBeGreaterThanOrEqual(100);
		}
	});

	it('shows at most maxTiles tiles', () => {
		expect(name(LAPTOP, { count: 37, maxTiles: 1 })).toBe('1x1');
		expect(name(LAPTOP, { count: 37, maxTiles: 4 })).toBe('2x2');
		expect(name(LAPTOP, { count: 37, maxTiles: 6 })).toBe('3x2');
		expect(name(LAPTOP, { count: 37, maxTiles: 12 })).toBe('4x3');
		expect(name(LAPTOP, { count: 37, maxTiles: 25 })).toBe('5x5');
	});

	it('shows one row in an element that is too low for a well-shaped tile', () => {
		const low = { width: 1140, height: 110 };

		expect(selectGrid({ count: 37, maxTiles: 9, ...low }).rows).toBe(1);
		expect(selectGrid({ count: 2, maxTiles: 9, ...low }).name).toBe('2x1');
	});

	it('shows one tile in a tiny element', () => {
		expect(selectGrid({ count: 4, maxTiles: 9, width: 240, height: 135 }).name).toBe('1x1');
		expect(selectGrid({ count: 0, maxTiles: 9, width: 800, height: 600 }).name).toBe('1x1');
	});
});

describe('selectLastPageColumns', () => {
	const size = { width: LAPTOP.width, height: LAPTOP.height };
	const layout = selectGrid({ count: 37, maxTiles: 9, ...size });

	it('selects the columns for the tiles that are left', () => {
		expect(selectLastPageColumns({ count: 1, ...size }, layout)).toBe(1);
		expect(selectLastPageColumns({ count: 2, ...size }, layout)).toBe(2);
		expect(selectLastPageColumns({ count: 5, ...size }, layout)).toBe(3);
	});

	it('keeps the columns of the layout when no grid has a good shape', () => {
		const flat = { width: 1140, height: 110 };

		expect(selectLastPageColumns({ count: 3, ...flat }, { ...layout, columns: 4 })).toBe(3);
	});
});
