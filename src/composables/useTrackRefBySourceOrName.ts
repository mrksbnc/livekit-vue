import {
	getTrackByIdentifier,
	log,
	setupMediaTrack,
	type TrackSource,
	type TrackReference,
	type TrackReferenceOrPlaceholder,
	type TrackReferencePlaceholder,
} from '@livekit/components-core';
import { Track, type TrackPublication } from 'livekit-client';
import { computed, shallowRef, watchEffect, type ComputedRef } from 'vue';

export interface UseTrackRefBySourceOrName {
	readonly trackReference: ComputedRef<TrackReferenceOrPlaceholder>;
}

export function useTrackRefBySourceOrName(
	source: TrackSource<Track.Source>,
): UseTrackRefBySourceOrName {
	const publication = shallowRef<TrackPublication | undefined>(getTrackByIdentifier(source));

	const mediaTrackSetup = computed<ReturnType<typeof setupMediaTrack>>(() => {
		return setupMediaTrack(source);
	});

	watchEffect((onCleanup) => {
		try {
			const subscription = mediaTrackSetup.value.trackObserver.subscribe({
				next: (pub) => {
					publication.value = pub;
				},
				error: (error: unknown) => {
					log.error('Error in track observer:', error);
				},
			});

			onCleanup(() => {
				subscription.unsubscribe();
			});
		} catch (error) {
			log.error('Failed to subscribe to track observer:', error);
		}
	});

	const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
		const participant = source.participant;
		const trackSource = source.source ?? Track.Source.Unknown;

		if (publication.value === undefined) {
			const placeholder: TrackReferencePlaceholder = {
				participant,
				source: trackSource,
			};

			return placeholder;
		}

		const reference: TrackReference = {
			participant,
			source: trackSource,
			publication: publication.value,
		};

		return reference;
	});

	const result: UseTrackRefBySourceOrName = {
		trackReference,
	};

	return result;
}
