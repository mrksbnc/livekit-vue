import type { GridLayoutInfo } from '@livekit/components-core';

export interface GridOptions {
	/** How many tiles there are. */
	readonly count: number;
	/** The most tiles on a page. */
	readonly maxTiles: number;
	/** The size of the element, with its padding. */
	readonly width: number;
	readonly height: number;
}

interface Grid {
	readonly columns: number;
	readonly rows: number;
	readonly tileWidth: number;
	readonly tileHeight: number;
}

const GAP = 8;
/** How much lower the tiles are when the pagination takes a part of the height. */
const PAGINATION_HEIGHT = 40;
const TILE_RATIO = 16 / 9;
const MIN_TILE_RATIO = 0.6;
const MAX_TILE_RATIO = 2.6;
const MIN_TILE_WIDTH = 140;
const MIN_TILE_HEIGHT = 100;
/** The styles center a short last row for this many columns. */
const MAX_COLUMNS = 5;

function createGrid(
	columns: number,
	rows: number,
	{ width, height }: Pick<GridOptions, 'width' | 'height'>,
): Grid {
	return {
		columns,
		rows,
		tileWidth: Math.max(0, width - GAP * (columns + 1)) / columns,
		tileHeight: Math.max(0, height - GAP * (rows + 1)) / rows,
	};
}

function isWellShaped({ tileWidth, tileHeight }: Grid): boolean {
	return (
		tileWidth >= MIN_TILE_WIDTH &&
		tileHeight >= MIN_TILE_HEIGHT &&
		tileWidth >= tileHeight * MIN_TILE_RATIO &&
		tileWidth <= tileHeight * MAX_TILE_RATIO
	);
}

/** The width of the largest 16:9 box in a tile. */
function boxWidth({ tileWidth, tileHeight }: Grid): number {
	return Math.min(tileWidth, tileHeight * TILE_RATIO);
}

/** How close the tile is to 16:9, from 0 to 1. A flat tile loses more than a tall one. */
function shapeScore({ tileWidth, tileHeight }: Grid): number {
	const ratio = tileWidth / tileHeight / TILE_RATIO;

	return ratio > 1 ? ratio ** -1.5 : ratio ** 0.6;
}

function findBest(grids: readonly Grid[], score: (grid: Grid) => number): Grid | undefined {
	let best: Grid | undefined = undefined;
	let bestScore = -Infinity;

	for (const grid of grids) {
		const gridScore = score(grid);

		if (gridScore > bestScore) {
			best = grid;
			bestScore = gridScore;
		}
	}

	return best;
}

function toLayout({ columns, rows }: Pick<Grid, 'columns' | 'rows'>): GridLayoutInfo {
	return {
		name: `${columns}x${rows}`,
		columns,
		rows,
		maxTiles: columns * rows,
		minWidth: 0,
		minHeight: 0,
	};
}

/**
 * The grid that shows all `count` tiles with the largest tiles, or `undefined` when they would be
 * too small, too flat or too tall.
 */
function fitAll(count: number, size: Pick<GridOptions, 'width' | 'height'>): Grid | undefined {
	const grids: Grid[] = [];

	for (let columns = 1; columns <= count; columns++) {
		const rows = Math.ceil(count / columns);
		const lastRow = count - columns * (rows - 1);

		if (rows === 1 || (columns <= MAX_COLUMNS && lastRow * 3 >= columns)) {
			grids.push(createGrid(columns, rows, size));
		}
	}

	return findBest(
		grids.filter((grid) => count === 1 || isWellShaped(grid)),
		(grid) => boxWidth(grid) * (count / (grid.columns * grid.rows)) ** (1 / 3),
	);
}

/** The grid of a page: the most tiles that keep a good shape. */
function fitPage({ count, maxTiles, width, height }: GridOptions): Grid {
	const size = { width, height: height - PAGINATION_HEIGHT };
	const pageTiles = Math.min(count, maxTiles);
	const maxPageColumns = Math.min(MAX_COLUMNS, Math.ceil(Math.sqrt(maxTiles)));
	const grids: Grid[] = [];

	for (let columns = 1; columns <= pageTiles; columns++) {
		for (let rows = 1; columns * rows <= pageTiles; rows++) {
			if (rows === 1 || columns <= MAX_COLUMNS) {
				grids.push(createGrid(columns, rows, size));
			}
		}
	}

	return (
		findBest(
			grids.filter((grid) => grid.columns <= maxPageColumns && isWellShaped(grid)),
			(grid) => grid.columns * grid.rows * shapeScore(grid),
		) ??
		findBest(grids, (grid) => Math.round(boxWidth(grid)) + (grid.columns * grid.rows) / 1000) ??
		createGrid(1, 1, size)
	);
}

/**
 * Selects the columns and rows by the shape of the tiles, so that no tile is flat or tiny. Shows
 * all tiles when they fit on a page. Otherwise, selects the grid of a page.
 */
export function selectGrid(options: GridOptions): GridLayoutInfo {
	const { count, maxTiles } = options;

	return toLayout((count <= maxTiles ? fitAll(count, options) : undefined) ?? fitPage(options));
}

/** Selects the columns for a last page that has fewer tiles than `layout`. */
export function selectLastPageColumns(
	{ count, width, height }: Omit<GridOptions, 'maxTiles'>,
	layout: GridLayoutInfo,
): number {
	const grid = fitAll(count, { width, height: height - PAGINATION_HEIGHT });

	return Math.min(grid?.columns ?? layout.columns, count);
}
