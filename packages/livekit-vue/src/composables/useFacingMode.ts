import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { facingModeFromLocalTrack, LocalTrackPublication, Track } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

export type FacingMode = (typeof FACING_MODE)[keyof typeof FACING_MODE];

export interface UseFacingMode {
	readonly facingMode: ComputedRef<FacingMode>;
}

export interface FacingModeProps {
	readonly trackReference: TrackReferenceOrPlaceholder;
}

export const FACING_MODE = {
	USER: 'user',
	ENVIRONMENT: 'environment',
	LEFT: 'left',
	RIGHT: 'right',
	UNDEFINED: 'undefined',
} as const;

export function useFacingMode(props: FacingModeProps): UseFacingMode {
	const facingMode = computed<FacingMode>(() => {
		const { trackReference } = props;

		if (
			trackReference.source === Track.Source.Camera &&
			trackReference.publication instanceof LocalTrackPublication
		) {
			const localTrack = trackReference.publication.track;

			if (localTrack !== undefined) {
				const { facingMode: trackFacingMode } = facingModeFromLocalTrack(localTrack);

				return trackFacingMode;
			}
		}

		return FACING_MODE.UNDEFINED;
	});

	const facingModeResult: UseFacingMode = {
		facingMode,
	};

	return facingModeResult;
}
