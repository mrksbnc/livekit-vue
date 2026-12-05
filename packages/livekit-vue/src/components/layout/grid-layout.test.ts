import { GRID_LAYOUTS, type TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Room, Track } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, shallowRef, type ShallowRef } from 'vue';

import { GridLayout, RoomContextProvider } from '#/components/index.ts';

import { createParticipant } from '../../../test/participant.ts';

const size = vi.hoisted(() => ({ width: 1280, height: 720 }));

vi.mock('@vueuse/core', async (importOriginal) => {
	const actual = await importOriginal<Record<string, unknown>>();
	const { ref } = await import('vue');

	return {
		...actual,
		useElementSize: () => ({
			width: ref(size.width),
			height: ref(size.height),
			stop: () => undefined,
		}),
	};
});

interface GridCase {
	readonly count: number;
	readonly columns: number;
	readonly rows: number;
}

const LANDSCAPE_GRIDS: readonly GridCase[] = [
	{ count: 1, columns: 1, rows: 1 },
	{ count: 2, columns: 2, rows: 1 },
	{ count: 3, columns: 2, rows: 2 },
	{ count: 4, columns: 2, rows: 2 },
	{ count: 5, columns: 3, rows: 2 },
	{ count: 6, columns: 3, rows: 2 },
	{ count: 7, columns: 3, rows: 3 },
	{ count: 8, columns: 3, rows: 3 },
	{ count: 9, columns: 3, rows: 3 },
];

function tracks(count: number): TrackReferenceOrPlaceholder[] {
	return Array.from({ length: count }, (_, i) => ({
		participant: createParticipant(i),
		source: Track.Source.Camera,
	}));
}

interface MountedGrid {
	readonly wrapper: VueWrapper;
	readonly trackRefs: ShallowRef<TrackReferenceOrPlaceholder[]>;
}

async function mountGrid(
	initial: TrackReferenceOrPlaceholder[],
	props: Record<string, unknown> = {},
): Promise<MountedGrid> {
	const trackRefs = shallowRef(initial);
	const wrapper = mount(RoomContextProvider, {
		props: { room: new Room() },
		slots: {
			default: () =>
				h(
					GridLayout,
					{ ...props, tracks: trackRefs.value },
					{
						default: ({ trackRef }: { trackRef: TrackReferenceOrPlaceholder }) =>
							h('div', { class: 'tile' }, trackRef.participant.identity),
					},
				),
		},
	});
	await nextTick();
	const mounted: MountedGrid = { wrapper, trackRefs };

	return mounted;
}

function visible(wrapper: VueWrapper): string[] {
	return wrapper.findAll('.tile').map((tile) => tile.text());
}

function names(from: number, to: number): string[] {
	return Array.from({ length: to - from }, (_, i) => `user-${from + i}`);
}

async function page(wrapper: VueWrapper, direction: 'prev' | 'next'): Promise<void> {
	await wrapper.get(`.lk-pagination-${direction}`).trigger('click');
	await nextTick();
}

describe('GridLayout grids', () => {
	beforeEach(() => {
		size.width = 1280;
		size.height = 720;
	});

	it.each(LANDSCAPE_GRIDS)(
		'fits $count participant(s) in a $columns x $rows grid on one page',
		async ({ count, columns, rows }) => {
			const { wrapper } = await mountGrid(tracks(count));
			const grid = wrapper.get('.lk-grid-layout');

			expect(visible(wrapper)).toEqual(names(0, count));
			expect(grid.attributes('data-lk-pagination')).toBe('false');
			expect(grid.attributes('style')).toContain(`--vlk-col-count: ${columns}`);
			expect(grid.attributes('style')).toContain(`--vlk-row-count: ${rows}`);
			expect(grid.attributes('data-lk-columns')).toBe(`${columns}`);
			expect(wrapper.find('.lk-pagination-control').exists()).toBe(false);
		},
	);

	it('shows at most 9 participants on a page by default', async () => {
		const { wrapper } = await mountGrid(tracks(37));

		expect(wrapper.get('.lk-grid-layout').attributes('style')).toContain('--vlk-col-count: 3');
		expect(visible(wrapper)).toEqual(names(0, 9));
		expect(wrapper.get('.lk-pagination-next').text()).toBe('Other participants (28)');
		expect(wrapper.findAll('.lk-pagination-indicator > span')).toHaveLength(5);
	});

	it('sizes the columns for the tiles on the last page', async () => {
		const { wrapper } = await mountGrid(tracks(10));
		await page(wrapper, 'next');

		expect(visible(wrapper)).toEqual(['user-9']);
		expect(wrapper.get('.lk-grid-layout').attributes('style')).toContain('--vlk-col-count: 1');

		await page(wrapper, 'prev');

		expect(wrapper.get('.lk-grid-layout').attributes('style')).toContain('--vlk-col-count: 3');
	});

	it.each([
		{ maxTilesPerPage: 4, columns: 2, shown: 4 },
		{ maxTilesPerPage: 6, columns: 3, shown: 6 },
		{ maxTilesPerPage: 12, columns: 4, shown: 12 },
		{ maxTilesPerPage: 0, columns: 1, shown: 1 },
	])(
		'shows at most $shown participants on a page with maxTilesPerPage $maxTilesPerPage',
		async ({ maxTilesPerPage, columns, shown }) => {
			const { wrapper } = await mountGrid(tracks(20), { maxTilesPerPage });

			expect(visible(wrapper)).toEqual(names(0, shown));
			expect(wrapper.get('.lk-grid-layout').attributes('style')).toContain(
				`--vlk-col-count: ${columns}`,
			);
		},
	);

	it('fills the largest layout when layouts is set', async () => {
		const { wrapper } = await mountGrid(tracks(20), { layouts: GRID_LAYOUTS });

		expect(visible(wrapper)).toEqual(names(0, 20));
	});

	it('fits 20 participants in a 5 x 5 grid on one page', async () => {
		const { wrapper } = await mountGrid(tracks(20), { maxTilesPerPage: 25 });

		expect(wrapper.get('.lk-grid-layout').attributes('style')).toContain('--vlk-col-count: 5');
		expect(visible(wrapper)).toEqual(names(0, 20));
		expect(wrapper.find('.lk-pagination-control').exists()).toBe(false);
	});

	it('stacks two participants in a portrait container', async () => {
		size.width = 400;
		size.height = 700;
		const { wrapper } = await mountGrid(tracks(2));
		const style = wrapper.get('.lk-grid-layout').attributes('style');

		expect(style).toContain('--vlk-col-count: 1');
		expect(style).toContain('--vlk-row-count: 2');
		expect(visible(wrapper)).toEqual(names(0, 2));
	});
});

describe('GridLayout pages', () => {
	beforeEach(() => {
		size.width = 800;
		size.height = 600;
	});

	it('moves the tenth participant to a second page of a 3 x 3 grid', async () => {
		const { wrapper } = await mountGrid(tracks(10));

		expect(wrapper.get('.lk-grid-layout').attributes('data-lk-pagination')).toBe('true');
		expect(visible(wrapper)).toEqual(names(0, 9));
		expect(wrapper.find('.lk-pagination-prev').exists()).toBe(false);
		expect(wrapper.get('.lk-pagination-next').text()).toBe('Other participants (1)');
		expect(wrapper.findAll('.lk-pagination-indicator > span')).toHaveLength(2);

		await page(wrapper, 'next');
		expect(visible(wrapper)).toEqual(['user-9']);
		expect(wrapper.get('.lk-pagination-prev').text()).toBe('Other participants (9)');
		expect(wrapper.find('.lk-pagination-next').exists()).toBe(false);
		expect(wrapper.get('.lk-pagination-indicator > [data-lk-active]').element).toBe(
			wrapper.findAll('.lk-pagination-indicator > span')[1]!.element,
		);

		await page(wrapper, 'prev');
		expect(visible(wrapper)).toEqual(names(0, 9));
	});

	it('walks three pages of a 3 x 3 grid', async () => {
		const { wrapper } = await mountGrid(tracks(21));

		expect(wrapper.get('.lk-pagination-next').text()).toBe('Other participants (12)');
		await page(wrapper, 'next');
		expect(wrapper.get('.lk-pagination-prev').text()).toBe('Other participants (9)');
		expect(wrapper.get('.lk-pagination-next').text()).toBe('Other participants (3)');
		expect(visible(wrapper)).toEqual(names(9, 18));
		await page(wrapper, 'next');
		expect(visible(wrapper)).toEqual(names(18, 21));
	});

	it('pages a 4 x 4 grid when 20 participants do not fit', async () => {
		size.width = 600;
		size.height = 500;
		const { wrapper } = await mountGrid(tracks(20), { maxTilesPerPage: 25 });

		expect(wrapper.get('.lk-grid-layout').attributes('style')).toContain('--vlk-col-count: 4');
		expect(visible(wrapper)).toEqual(names(0, 16));
		await page(wrapper, 'next');
		expect(visible(wrapper)).toEqual(names(16, 20));
	});

	it('shows six participants on a page of a low grid', async () => {
		size.width = 1440;
		size.height = 631;
		const { wrapper } = await mountGrid(tracks(37));
		const style = wrapper.get('.lk-grid-layout').attributes('style');

		expect(style).toContain('--vlk-col-count: 3');
		expect(style).toContain('--vlk-row-count: 2');
		expect(visible(wrapper)).toEqual(names(0, 6));
	});

	it('shows eight participants on a page of a phone', async () => {
		size.width = 390;
		size.height = 664;
		const { wrapper } = await mountGrid(tracks(37));
		const style = wrapper.get('.lk-grid-layout').attributes('style');

		expect(style).toContain('--vlk-col-count: 2');
		expect(style).toContain('--vlk-row-count: 4');
		expect(visible(wrapper)).toEqual(names(0, 8));
	});

	it('returns to the last page left when participants leave', async () => {
		const all = tracks(12);
		const { wrapper, trackRefs } = await mountGrid(all);
		await page(wrapper, 'next');
		expect(visible(wrapper)).toEqual(names(9, 12));

		trackRefs.value = all.slice(0, 9);
		await nextTick();

		expect(visible(wrapper)).toEqual(names(0, 9));
		expect(wrapper.find('.lk-pagination-control').exists()).toBe(false);
		expect(wrapper.get('.lk-grid-layout').attributes('data-lk-pagination')).toBe('false');
	});

	it('keeps the page when participants join', async () => {
		const all = tracks(20);
		const { wrapper, trackRefs } = await mountGrid(all.slice(0, 12));
		await page(wrapper, 'next');

		trackRefs.value = all;
		await nextTick();

		expect(wrapper.get('.lk-pagination-next').text()).toBe('Other participants (2)');
		expect(visible(wrapper)).toEqual(names(9, 18));
	});

	it('keeps the page when a participant on another page speaks', async () => {
		const all = tracks(27);
		const { wrapper, trackRefs } = await mountGrid(all);
		await page(wrapper, 'next');

		const speaker = all[20]!.participant;
		speaker.isSpeaking = true;
		speaker.audioLevel = 1;
		speaker.lastSpokeAt = new Date();
		trackRefs.value = [...all];
		await nextTick();

		expect(visible(wrapper)).toEqual(names(9, 18));

		await page(wrapper, 'prev');

		expect(visible(wrapper)).toContain('user-20');
	});

	it('puts the tracks of a custom order on the first page, and keeps the other tiles', async () => {
		const order = shallowRef<readonly string[]>([]);
		const { wrapper } = await mountGrid(tracks(27), {
			customSortFunction: (refs: TrackReferenceOrPlaceholder[]) =>
				refs.toSorted(
					(a, b) =>
						Number(order.value.includes(b.participant.identity)) -
						Number(order.value.includes(a.participant.identity)),
				),
		});

		expect(visible(wrapper)).toEqual(names(0, 9));

		order.value = ['user-20'];
		await nextTick();

		const shown = visible(wrapper);

		expect(shown).toHaveLength(9);
		expect(shown).toContain('user-20');
		expect(shown.slice(0, 8)).toEqual(names(0, 8));
	});

	it('starts on the page of its model, and reports the page it moves to', async () => {
		const pages: number[] = [];
		const { wrapper } = await mountGrid(tracks(27), {
			page: 2,
			'onUpdate:page': (current: number) => pages.push(current),
		});

		expect(visible(wrapper)).toEqual(names(9, 18));

		await page(wrapper, 'next');

		expect(pages).toEqual([3]);
	});
});
