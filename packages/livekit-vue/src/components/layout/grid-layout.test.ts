import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Room, Track } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, shallowRef, type ShallowRef } from 'vue';

import { GridLayout, RoomContextProvider } from '@/components';

import { createParticipant } from '../../../test/participant';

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
	{ count: 5, columns: 3, rows: 3 },
	{ count: 6, columns: 3, rows: 3 },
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

async function mountGrid(initial: TrackReferenceOrPlaceholder[]): Promise<MountedGrid> {
	const trackRefs = shallowRef(initial);
	const wrapper = mount(RoomContextProvider, {
		props: { room: new Room() },
		slots: {
			default: () =>
				h(
					GridLayout,
					{ tracks: trackRefs.value },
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

async function page(wrapper: VueWrapper, label: 'Next page' | 'Previous page'): Promise<void> {
	await wrapper.get(`.lk-pagination-control [aria-label="${label}"]`).trigger('click');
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
			expect(wrapper.find('.lk-pagination-control').exists()).toBe(false);
		},
	);

	it('fits 20 participants in a 5 x 5 grid on one page', async () => {
		const { wrapper } = await mountGrid(tracks(20));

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
		expect(wrapper.get('.lk-pagination-count').text()).toBe('1 of 2');
		expect(wrapper.findAll('.lk-pagination-indicator > span')).toHaveLength(2);

		await page(wrapper, 'Next page');
		expect(visible(wrapper)).toEqual(['user-9']);
		expect(wrapper.get('.lk-pagination-count').text()).toBe('2 of 2');
		expect(wrapper.get('.lk-pagination-indicator > [data-lk-active]').element).toBe(
			wrapper.findAll('.lk-pagination-indicator > span')[1]!.element,
		);

		await page(wrapper, 'Next page');
		expect(visible(wrapper)).toEqual(['user-9']);

		await page(wrapper, 'Previous page');
		expect(visible(wrapper)).toEqual(names(0, 9));
	});

	it('walks three pages of a 3 x 3 grid', async () => {
		const { wrapper } = await mountGrid(tracks(21));

		expect(wrapper.get('.lk-pagination-count').text()).toBe('1 of 3');
		await page(wrapper, 'Next page');
		expect(visible(wrapper)).toEqual(names(9, 18));
		await page(wrapper, 'Next page');
		expect(visible(wrapper)).toEqual(names(18, 21));
	});

	it('pages a 4 x 4 grid when a 5 x 5 grid does not fit', async () => {
		size.width = 1000;
		size.height = 720;
		const { wrapper } = await mountGrid(tracks(20));

		expect(wrapper.get('.lk-grid-layout').attributes('style')).toContain('--vlk-col-count: 4');
		expect(visible(wrapper)).toEqual(names(0, 16));
		await page(wrapper, 'Next page');
		expect(visible(wrapper)).toEqual(names(16, 20));
	});

	it('returns to the last page left when participants leave', async () => {
		const all = tracks(12);
		const { wrapper, trackRefs } = await mountGrid(all);
		await page(wrapper, 'Next page');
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
		await page(wrapper, 'Next page');

		trackRefs.value = all;
		await nextTick();

		expect(wrapper.get('.lk-pagination-count').text()).toBe('2 of 3');
		expect(visible(wrapper)).toEqual(names(9, 18));
	});
});
