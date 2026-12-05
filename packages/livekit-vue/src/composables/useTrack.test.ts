import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { Participant, TrackPublication } from 'livekit-client';
import { Track } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { computed, shallowRef, toValue } from 'vue';

import { useTrack } from '#/composables/useTrack.ts';
import { useTrackByName } from '#/composables/useTrackByName.ts';
import { useTrackRefBySourceOrName } from '#/composables/useTrackRefBySourceOrName.ts';
import { useEnsureParticipant } from '#/context/participant.context.ts';

vi.mock('#/context/participant.context.ts', () => ({ useEnsureParticipant: vi.fn() }));
vi.mock('#/composables/useTrackRefBySourceOrName.ts', () => ({
	useTrackRefBySourceOrName: vi.fn(),
}));

describe('useTrack and useTrackByName', () => {
	const participant = { identity: 'alice' } as unknown as Participant;
	const trackReference = shallowRef<TrackReferenceOrPlaceholder>({
		participant,
		source: Track.Source.Camera,
	});

	beforeEach(() => {
		trackReference.value = { participant, source: Track.Source.Camera };
		vi.mocked(useEnsureParticipant).mockReturnValue(shallowRef(participant));
		vi.mocked(useTrackRefBySourceOrName).mockReturnValue({
			trackReference: computed(() => trackReference.value),
		});
	});

	it('looks up a track by source', () => {
		useTrack({ source: Track.Source.Camera, participant });

		expect(toValue(vi.mocked(useEnsureParticipant).mock.lastCall?.[0])).toBe(participant);
		expect(useTrackRefBySourceOrName).toHaveBeenCalledWith({
			source: Track.Source.Camera,
			participant,
		});
	});

	it('reports a track as available only when it is published and unmuted', () => {
		const { isTrackAvailable } = useTrack({ source: Track.Source.Camera });

		expect(isTrackAvailable.value).toBe(false);

		trackReference.value = {
			participant,
			source: Track.Source.Camera,
			publication: { track: {}, isMuted: true } as unknown as TrackPublication,
		};

		expect(isTrackAvailable.value).toBe(false);

		trackReference.value = {
			participant,
			source: Track.Source.Camera,
			publication: { track: {}, isMuted: false } as unknown as TrackPublication,
		};

		expect(isTrackAvailable.value).toBe(true);
	});

	it('looks up a track by name', () => {
		const result = useTrackByName({ name: 'screen' });

		expect(toValue(vi.mocked(useEnsureParticipant).mock.lastCall?.[0])).toBeUndefined();
		expect(useTrackRefBySourceOrName).toHaveBeenCalledWith({ name: 'screen', participant });
		expect(result.trackReference.value).toBe(trackReference.value);
	});
});
