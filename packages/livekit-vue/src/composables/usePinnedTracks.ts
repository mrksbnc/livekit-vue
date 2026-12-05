import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { computed, type ComputedRef } from 'vue';

import { useEnsureLayoutContext, type LayoutContext } from '#/context/layout.context.ts';

export interface UsePinnedTracks {
	readonly pinnedTracks: ComputedRef<TrackReferenceOrPlaceholder[]>;
}

export interface UsePinnedTracksProps {
	readonly context?: LayoutContext;
}

export function usePinnedTracks(props: UsePinnedTracksProps): UsePinnedTracks {
	const layoutContext = useEnsureLayoutContext(props.context);

	const pinnedTracks = computed<TrackReferenceOrPlaceholder[]>(() => {
		return layoutContext.value.pin.state.value;
	});

	const result: UsePinnedTracks = {
		pinnedTracks,
	};

	return result;
}
