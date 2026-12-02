import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { Track } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

import { useTracks } from '@/composables/useTracks';

export function useCameraTracks(): ComputedRef<TrackReferenceOrPlaceholder[]> {
	const { trackReferences } = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], {
		onlySubscribed: false,
	});

	return trackReferences;
}

export function useFirstCameraTrack(): ComputedRef<TrackReferenceOrPlaceholder | undefined> {
	const tracks = useCameraTracks();

	return computed<TrackReferenceOrPlaceholder | undefined>(() => {
		return tracks.value[0];
	});
}
