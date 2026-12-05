import * as componentsCore from '@livekit/components-core';
import type { TrackIdentifier } from '@livekit/components-core';
import type { Participant, TrackPublication } from 'livekit-client';
import { Track } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTrackRefBySource } from '#/composables/useTrackRefBySource.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, getTrackByIdentifier: vi.fn(), setupMediaTrack: vi.fn() };
});

describe('useTrackRefBySource', () => {
	const participant = { identity: 'alice' } as unknown as Participant;
	const publication = { trackSid: 'TR_1' } as unknown as TrackPublication;
	const identifier: TrackIdentifier = { participant, source: Track.Source.Camera };
	let subject: Subject<TrackPublication | undefined>;

	beforeEach(() => {
		subject = new Subject();
		vi.mocked(componentsCore.getTrackByIdentifier).mockReturnValue(undefined);
		vi.mocked(componentsCore.setupMediaTrack).mockReturnValue({
			trackObserver: subject,
		} as never);
	});

	it('returns a placeholder while the track is not published', () => {
		const { result } = runInScope(() => useTrackRefBySource({ options: identifier }));

		expect(result.trackReference.value).toEqual({ participant, source: Track.Source.Camera });
	});

	it('starts with the publication the participant already has', () => {
		vi.mocked(componentsCore.getTrackByIdentifier).mockReturnValue(publication);

		const { result } = runInScope(() => useTrackRefBySource({ options: identifier }));

		expect(result.trackReference.value.publication).toBe(publication);
	});

	it('follows the track observer', () => {
		const { result } = runInScope(() => useTrackRefBySource({ options: identifier }));

		subject.next(publication);

		expect(result.trackReference.value).toEqual({
			participant,
			source: Track.Source.Camera,
			publication,
		});

		subject.next(undefined);

		expect(result.trackReference.value.publication).toBeUndefined();
	});

	it('uses the unknown source for a track found by name', () => {
		const byName = { participant, name: 'screen' } as unknown as TrackIdentifier;
		const { result } = runInScope(() => useTrackRefBySource({ options: byName }));

		expect(result.trackReference.value.source).toBe(Track.Source.Unknown);
	});

	it('logs when the observer fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		runInScope(() => useTrackRefBySource({ options: identifier }));
		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith('Error in track observer:', expect.any(Error));
	});

	it('logs when the subscription throws', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		vi.mocked(componentsCore.setupMediaTrack).mockReturnValue({
			trackObserver: {
				subscribe: () => {
					throw new Error('broken');
				},
			},
		} as never);

		runInScope(() => useTrackRefBySource({ options: identifier }));

		expect(logSpy).toHaveBeenCalledWith(
			'Failed to subscribe to track observer:',
			expect.any(Error),
		);
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() => useTrackRefBySource({ options: identifier }));

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
