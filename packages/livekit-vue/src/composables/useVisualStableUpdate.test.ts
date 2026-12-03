import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { Track, type Participant } from 'livekit-client';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick, reactive, shallowRef, type ShallowRef } from 'vue';

import {
	useVisualStableUpdate,
	type UseVisualStableUpdate,
	type UseVisualStableUpdateProps,
} from '@/composables/useVisualStableUpdate';

import { createParticipant } from '../../test/participant';
import { runInScope, stopScopes } from '../../test/scope';

const PAGE_SIZE = 3;

interface Grid extends UseVisualStableUpdate {
	readonly tracks: ShallowRef<TrackReferenceOrPlaceholder[]>;
	readonly page: { size: number };
}

function people(count: number): Participant[] {
	return Array.from({ length: count }, (_, i) => createParticipant(i));
}

function cameras(participants: Participant[]): TrackReferenceOrPlaceholder[] {
	return participants.map((participant) => ({ participant, source: Track.Source.Camera }));
}

function mountGrid(
	participants: Participant[],
	customSortFunction?: UseVisualStableUpdateProps['customSortFunction'],
): Grid {
	const tracks = shallowRef<TrackReferenceOrPlaceholder[]>(cameras(participants));
	const page = reactive({ size: PAGE_SIZE });
	const { result } = runInScope(() =>
		useVisualStableUpdate({
			trackReferences: tracks,
			get maxItemsOnPage() {
				return page.size;
			},
			customSortFunction,
		}),
	);
	const grid: Grid = { ...result, tracks, page };

	return grid;
}

function speak(participant: Participant, speaking: boolean): void {
	participant.isSpeaking = speaking;
	participant.audioLevel = speaking ? 1 : 0;

	if (speaking) {
		participant.lastSpokeAt = new Date();
	}
}

function identities(grid: Grid): string[] {
	return grid.updatedTrackReferences.value.map((track) => track.participant.identity);
}

function person(participants: Participant[], index: number): Participant {
	const participant = participants[index];

	if (participant === undefined) {
		throw new Error(`No participant ${index}`);
	}

	return participant;
}

describe('useVisualStableUpdate', () => {
	afterEach(stopScopes);

	it('moves a participant who speaks on another page to the first page', async () => {
		const participants = people(7);
		const grid = mountGrid(participants);

		expect(identities(grid).slice(0, PAGE_SIZE)).toEqual(['user-0', 'user-1', 'user-2']);

		speak(person(participants, 5), true);
		grid.tracks.value = cameras(participants);
		await nextTick();

		expect(identities(grid)).toEqual([
			'user-0',
			'user-1',
			'user-5',
			'user-3',
			'user-4',
			'user-2',
			'user-6',
		]);
	});

	it('keeps the order of the first page when a participant on it speaks', async () => {
		const participants = people(7);
		const grid = mountGrid(participants);

		speak(person(participants, 2), true);
		grid.tracks.value = cameras(participants);
		await nextTick();

		expect(identities(grid).slice(0, PAGE_SIZE)).toEqual(['user-0', 'user-1', 'user-2']);
	});

	it('keeps a participant on the first page after they stop speaking', async () => {
		const participants = people(7);
		const grid = mountGrid(participants);

		speak(person(participants, 5), true);
		grid.tracks.value = cameras(participants);
		await nextTick();
		speak(person(participants, 5), false);
		grid.tracks.value = cameras(participants);
		await nextTick();

		expect(identities(grid).slice(0, PAGE_SIZE)).toContain('user-5');
	});

	it('shows the speakers first when the page size changes', async () => {
		const participants = people(7);
		const grid = mountGrid(participants);

		speak(person(participants, 2), true);
		grid.tracks.value = cameras(participants);
		grid.page.size = 2;
		await nextTick();

		expect(identities(grid).slice(0, 2)).toEqual(['user-2', 'user-0']);
	});

	it('uses the custom sort function in place of the default order', async () => {
		const participants = people(4);
		const grid = mountGrid(participants, (tracks) => tracks.toReversed());

		expect(identities(grid)).toEqual(['user-3', 'user-2', 'user-1', 'user-0']);

		speak(person(participants, 0), true);
		grid.tracks.value = cameras(participants);
		await nextTick();

		expect(identities(grid)).toEqual(['user-3', 'user-2', 'user-1', 'user-0']);
	});
});
