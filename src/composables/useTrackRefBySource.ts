import {
	getTrackByIdentifier,
	log,
	setupMediaTrack,
	type TrackIdentifier,
	type TrackReference,
	type TrackReferenceOrPlaceholder,
	type TrackReferencePlaceholder,
} from '@livekit/components-core';
import { Track, type TrackPublication } from 'livekit-client';
import { computed, shallowRef, watchEffect, type ComputedRef } from 'vue';

export interface UseTrackRefBySourceOrName {
	readonly trackReference: ComputedRef<TrackReferenceOrPlaceholder>;
}

export interface UseTrackRefBySourceOrNameProps {
	readonly options: TrackIdentifier;
}

export function useTrackRefBySource(
	props: UseTrackRefBySourceOrNameProps,
): UseTrackRefBySourceOrName {
	const publication = shallowRef<TrackPublication | undefined>(getTrackByIdentifier(props.options));

	const mediaTrackSetup = computed<ReturnType<typeof setupMediaTrack>>(() => {
		return setupMediaTrack(props.options);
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
		const participant = props.options.participant;
		const trackSource = props.options.source ?? Track.Source.Unknown;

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
