import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Room, Track } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, effectScope, h, nextTick, ref, type Component, type VNode } from 'vue';

import {
	CarouselLayout,
	FocusLayout,
	FocusLayoutContainer,
	GridLayout,
	LayoutContextProvider,
	RoomContextProvider,
} from '#/components/index.ts';
import { usePagination } from '#/composables/usePagination.ts';
import { useMaybeFeatureContext } from '#/context/feature.context.ts';
import { useLayoutContext } from '#/context/layout.context.ts';

import { createParticipant } from '../../../test/participant.ts';

function tracks(count: number): TrackReferenceOrPlaceholder[] {
	return Array.from({ length: count }, (_, i) => ({
		participant: createParticipant(i),
		source: Track.Source.Camera,
	}));
}

function inRoom(
	component: Component,
	props: Record<string, unknown>,
	slots: Record<string, () => VNode> = {},
): VueWrapper {
	return mount(RoomContextProvider, {
		props: { room: new Room() },
		slots: { default: () => h(component, props, slots) },
	});
}

describe('GridLayout', () => {
	it('renders one tile per track on the page', () => {
		const wrapper = inRoom(
			GridLayout,
			{ tracks: tracks(1) },
			{ default: () => h('div', { class: 'tile' }) },
		);
		const grid = wrapper.get('.lk-grid-layout');

		expect(grid.findAll('.tile')).toHaveLength(1);
		expect(grid.attributes('data-lk-pagination')).toBe('false');
		expect(wrapper.find('.lk-pagination-control').exists()).toBe(false);
	});

	it('pages the tracks that do not fit', () => {
		const wrapper = inRoom(
			GridLayout,
			{ tracks: tracks(3), maxTilesPerPage: 1 },
			{ default: () => h('div', { class: 'tile' }) },
		);

		expect(wrapper.findAll('.tile')).toHaveLength(1);
		expect(wrapper.get('.lk-grid-layout').attributes('data-lk-pagination')).toBe('true');
		expect(wrapper.find('.lk-pagination-control').exists()).toBe(true);
		expect(wrapper.findAll('.lk-pagination-indicator > span')).toHaveLength(3);
	});

	it('renders a ParticipantTile by default', () => {
		const wrapper = inRoom(GridLayout, { tracks: tracks(1) });
		expect(wrapper.find('.lk-participant-tile').exists()).toBe(true);
	});

	it('provides the feature flags to its tiles', () => {
		let autoSubscription: boolean | undefined;
		const Probe = defineComponent(() => {
			autoSubscription = useMaybeFeatureContext()?.value.autoSubscription;
			return () => null;
		});
		inRoom(
			GridLayout,
			{ tracks: tracks(1), manageSubscription: true },
			{ default: () => h(Probe) },
		);
		expect(autoSubscription).toBe(true);
	});
});

describe('CarouselLayout', () => {
	it('renders an aside with an orientation and the tiles', () => {
		const wrapper = inRoom(
			CarouselLayout,
			{ tracks: tracks(2), orientation: 'horizontal' },
			{ default: () => h('div', { class: 'tile' }) },
		);
		const aside = wrapper.get('aside.lk-carousel');

		expect(aside.attributes('data-lk-orientation')).toBe('horizontal');
		expect(aside.attributes('style')).toContain('--vlk-max-visible-tiles');
		expect(aside.findAll('.tile')).toHaveLength(2);
	});

	it('asks a custom function for the order', () => {
		const all = tracks(3);
		const customSortFunction = vi.fn((refs: TrackReferenceOrPlaceholder[]) => refs);

		inRoom(
			CarouselLayout,
			{ tracks: all, customSortFunction },
			{ default: () => h('div', { class: 'tile' }) },
		);

		expect(customSortFunction).toHaveBeenCalledWith(all);
	});
});

describe('FocusLayout', () => {
	it('renders the focused track in a tile inside the container', () => {
		const wrapper = mount(RoomContextProvider, {
			props: { room: new Room() },
			slots: {
				default: () =>
					h(FocusLayoutContainer, null, {
						default: () => h(FocusLayout, { trackRef: tracks(1)[0] }),
					}),
			},
		});

		expect(wrapper.find('.lk-focus-layout .lk-participant-tile').exists()).toBe(true);
	});
});

describe('LayoutContextProvider', () => {
	it('emits pinChange and widgetChange', async () => {
		let layout: ReturnType<typeof useLayoutContext> | undefined;
		const Probe = defineComponent(() => {
			layout = useLayoutContext();
			return () => null;
		});
		const wrapper = mount(LayoutContextProvider, { slots: { default: () => h(Probe) } });

		const trackRef = tracks(1)[0]!;
		layout!.value.pin.dispatch({ msg: 'set_pin', trackReference: trackRef });
		layout!.value.widget.dispatch({ msg: 'toggle_chat' });
		await nextTick();

		expect(wrapper.emitted('pinChange')?.[0]?.[0]).toEqual([trackRef]);
		expect(wrapper.emitted('widgetChange')?.[0]?.[0]).toMatchObject({ showChat: true });
	});
});

describe('usePagination', () => {
	it('shows only the remaining tracks on the last page', () => {
		const scope = effectScope();
		const pagination = scope.run(() => usePagination(9, tracks(10)))!;

		pagination.nextPage();
		expect(pagination.firstItemIndex.value).toBe(9);
		expect(pagination.lastItemIndex.value).toBe(10);
		expect(pagination.tracks.value.map((track) => track.participant.identity)).toEqual(['user-9']);
		scope.stop();
	});

	it('follows a reactive page size', async () => {
		const scope = effectScope();
		const perPage = ref(2);
		const pagination = scope.run(() => usePagination(perPage, tracks(5)))!;

		expect(pagination.totalPageCount.value).toBe(3);
		perPage.value = 5;
		await nextTick();
		expect(pagination.totalPageCount.value).toBe(1);
		expect(pagination.tracks.value).toHaveLength(5);
		scope.stop();
	});
});
