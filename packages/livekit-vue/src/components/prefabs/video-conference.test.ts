import type { ReceivedChatMessage, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils';
import { Room, Track } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, shallowRef } from 'vue';

import { RoomContextProvider, VideoConference } from '#/components/index.ts';
import type * as TracksModule from '#/composables/useTracks.ts';

import { createParticipant } from '../../../test/participant.ts';

const conference = vi.hoisted(() => ({
	width: 800,
	height: 600,
	tracks: undefined as unknown,
}));

vi.mock('@vueuse/core', async (importOriginal) => {
	const actual = await importOriginal<Record<string, unknown>>();
	const { ref } = await import('vue');

	return {
		...actual,
		useElementSize: () => ({
			width: ref(conference.width),
			height: ref(conference.height),
			stop: () => undefined,
		}),
	};
});

vi.mock('#/composables/useTracks.ts', async (importOriginal) => {
	const actual = await importOriginal<typeof TracksModule>();

	return {
		...actual,
		useTracks: (...args: Parameters<typeof actual.useTracks>) => {
			const [sources] = args;
			const camera = sources.some(
				(source) => typeof source === 'object' && source.source === Track.Source.Camera,
			);

			return camera ? { trackReferences: conference.tracks } : actual.useTracks(...args);
		},
	};
});

vi.mock('#/composables/useChat.ts', async () => {
	const { ref, shallowRef: vueShallowRef } = await import('vue');

	return {
		useChat: () => ({
			chatMessages: vueShallowRef<ReceivedChatMessage[]>([]),
			isSending: ref(false),
			send: vi.fn().mockResolvedValue(undefined),
		}),
	};
});

const people = Array.from({ length: 20 }, (_, i) => createParticipant(i));

function cameras(count: number): TrackReferenceOrPlaceholder[] {
	return people.slice(0, count).map((participant) => ({
		participant,
		source: Track.Source.Camera,
	}));
}

const tracks = shallowRef<TrackReferenceOrPlaceholder[]>([]);

async function setTracks(next: TrackReferenceOrPlaceholder[]): Promise<void> {
	tracks.value = next;
	await nextTick();
	await nextTick();
}

function mountConference(props: Record<string, unknown> = {}): VueWrapper {
	return mount(RoomContextProvider, {
		props: { room: new Room() },
		slots: { default: () => h(VideoConference, props) },
	});
}

function names(wrapper: VueWrapper, selector: string): string[] {
	return wrapper.findAll(`${selector} .lk-participant-name`).map((name) => name.text());
}

function tileOf(wrapper: VueWrapper, identity: string): DOMWrapper<Element> {
	const tile = wrapper
		.findAll('.lk-participant-tile')
		.find((candidate) => candidate.find('.lk-participant-name').text() === identity);

	if (tile === undefined) {
		throw new Error(`No tile for ${identity}`);
	}

	return tile;
}

async function click(wrapper: VueWrapper, selector: string): Promise<void> {
	await wrapper.get(selector).trigger('click');
	await nextTick();
}

describe('VideoConference pinning', () => {
	beforeEach(() => {
		conference.width = 800;
		conference.height = 600;
		conference.tracks = tracks;
		tracks.value = cameras(12);
	});

	it('pins a participant from the second page of the grid and unpins back to the grid', async () => {
		const wrapper = mountConference();
		await nextTick();
		expect(names(wrapper, '.lk-grid-layout')).toHaveLength(9);

		await click(wrapper, '.lk-pagination-next');
		expect(names(wrapper, '.lk-grid-layout')).toEqual(['user-9', 'user-10', 'user-11']);

		await tileOf(wrapper, 'user-10').get('.lk-focus-toggle').trigger('click');
		await nextTick();

		expect(wrapper.find('.lk-grid-layout').exists()).toBe(false);
		expect(names(wrapper, '.lk-focus-layout > .lk-participant-tile')).toEqual(['user-10']);
		expect(names(wrapper, '.lk-carousel')).toHaveLength(11);
		expect(names(wrapper, '.lk-carousel')).not.toContain('user-10');
		expect(
			wrapper
				.get('.lk-focus-layout > .lk-participant-tile .lk-focus-toggle')
				.attributes('aria-label'),
		).toBe('Unpin');

		await click(wrapper, '.lk-focus-layout > .lk-participant-tile .lk-focus-toggle');

		expect(wrapper.find('.lk-focus-layout').exists()).toBe(false);
		expect(names(wrapper, '.lk-grid-layout')).toEqual(['user-9', 'user-10', 'user-11']);
		expect(wrapper.get('.lk-pagination-prev').text()).toBe('Other participants (9)');
	});

	it('shows at most maxTilesPerPage participants on a page', async () => {
		const wrapper = mountConference({ maxTilesPerPage: 4 });
		await nextTick();

		expect(names(wrapper, '.lk-grid-layout')).toHaveLength(4);
		expect(wrapper.get('.lk-pagination-next').text()).toBe('Other participants (8)');
	});

	it('moves the pin to another participant and unpins them', async () => {
		const wrapper = mountConference();
		await nextTick();
		await tileOf(wrapper, 'user-3').get('.lk-focus-toggle').trigger('click');
		await nextTick();
		await tileOf(wrapper, 'user-5').get('.lk-focus-toggle').trigger('click');
		await nextTick();

		expect(names(wrapper, '.lk-focus-layout > .lk-participant-tile')).toEqual(['user-5']);
		expect(names(wrapper, '.lk-carousel')).toContain('user-3');

		const button = wrapper.get('.lk-focus-layout > .lk-participant-tile .lk-focus-toggle');

		expect(button.attributes('aria-label')).toBe('Unpin');

		await button.trigger('click');
		await nextTick();

		expect(wrapper.find('.lk-focus-layout').exists()).toBe(false);
	});

	it('keeps the pin while participants join', async () => {
		const wrapper = mountConference();
		await nextTick();
		await tileOf(wrapper, 'user-3').get('.lk-focus-toggle').trigger('click');
		await nextTick();

		await setTracks(cameras(20));

		expect(names(wrapper, '.lk-focus-layout > .lk-participant-tile')).toEqual(['user-3']);
		expect(names(wrapper, '.lk-carousel')).toHaveLength(19);
	});

	it('keeps the pin while other participants leave', async () => {
		const wrapper = mountConference();
		await nextTick();
		await tileOf(wrapper, 'user-3').get('.lk-focus-toggle').trigger('click');
		await nextTick();

		await setTracks(cameras(5));

		expect(names(wrapper, '.lk-focus-layout > .lk-participant-tile')).toEqual(['user-3']);
		expect(names(wrapper, '.lk-carousel')).toHaveLength(4);
	});

	it('returns to the grid when the pinned participant leaves', async () => {
		const wrapper = mountConference();
		await nextTick();
		await click(wrapper, '.lk-pagination-next');
		await tileOf(wrapper, 'user-10').get('.lk-focus-toggle').trigger('click');
		await nextTick();

		await setTracks(cameras(12).filter((track) => track.participant.identity !== 'user-10'));

		expect(wrapper.find('.lk-focus-layout').exists()).toBe(false);
		expect(names(wrapper, '.lk-grid-layout')).not.toContain('user-10');
		expect(wrapper.findAll('.lk-grid-layout .lk-participant-tile').length).toBeGreaterThan(0);
	});
});
