import type { TrackReference, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { createInjectionState } from '@vueuse/core';
import { shallowRef, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { usePropOrContext } from '#/internal/refs.ts';

import { NoContextDataProvidedError } from './error.ts';

export type TrackRefContext = ShallowRef<TrackReferenceOrPlaceholder>;

const [useProvideTrackRefContext, useTrackRefContextRaw] = createInjectionState(
	(ref: TrackReference | TrackReferenceOrPlaceholder): TrackRefContext => {
		return shallowRef(ref);
	},
);

export { useProvideTrackRefContext, useTrackRefContextRaw };

export function useMaybeTrackRefContext(): TrackRefContext | undefined {
	return useTrackRefContextRaw();
}

export function useTrackRefContext(): TrackRefContext {
	const context = useMaybeTrackRefContext();

	if (context === undefined) {
		throw new NoContextDataProvidedError(
			'Please call `useProvideTrackRefContext` on the appropriate parent component',
		);
	}

	return context;
}

/**
 * The track reference of `trackRef`, or else of the context. Pass a getter, such as
 * `() => props.trackRef`, and the result follows the prop.
 */
export function useEnsureTrackRef(
	trackRef?: MaybeRefOrGetter<TrackReferenceOrPlaceholder | undefined>,
): TrackRefContext {
	if (trackRef === undefined) {
		return useTrackRefContext();
	}

	return usePropOrContext<TrackReferenceOrPlaceholder>(
		trackRef,
		useMaybeTrackRefContext(),
		'Please pass a track reference, or call `useProvideTrackRefContext` on the appropriate parent component',
	);
}
