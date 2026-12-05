import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { LocalTrackPublication, Participant, Track } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';

import { FACING_MODE, useFacingMode } from './useFacingMode.ts';

vi.mock('livekit-client', async (importOriginal) => {
	const actual = await importOriginal<Record<string, unknown>>();

	return {
		...actual,
		facingModeFromLocalTrack: () => ({ facingMode: 'user' }),
	};
});

function localTrackRef(source: Track.Source): TrackReferenceOrPlaceholder {
	const publication: unknown = Object.create(LocalTrackPublication.prototype);

	if (!(publication instanceof LocalTrackPublication)) {
		throw new TypeError('Expected a local track publication');
	}

	Object.defineProperty(publication, 'track', { value: { source } });

	return {
		participant: new Participant('PA_local', 'local'),
		source,
		publication,
	};
}

describe('useFacingMode', () => {
	it('reads the facing mode of the local camera', () => {
		const { facingMode } = useFacingMode({ trackReference: localTrackRef(Track.Source.Camera) });

		expect(facingMode.value).toBe(FACING_MODE.USER);
	});

	it('does not give a local screen share a facing mode', () => {
		const { facingMode } = useFacingMode({
			trackReference: localTrackRef(Track.Source.ScreenShare),
		});

		expect(facingMode.value).toBe(FACING_MODE.UNDEFINED);
	});

	it('does not give a placeholder a facing mode', () => {
		const { facingMode } = useFacingMode({
			trackReference: {
				participant: new Participant('PA_local', 'local'),
				source: Track.Source.Camera,
			},
		});

		expect(facingMode.value).toBe(FACING_MODE.UNDEFINED);
	});
});
