import {
	addMediaTimestampToTranscription as addTimestampsToTranscription,
	dedupeSegments,
	log,
	trackTranscriptionObserver,
	type ReceivedTranscriptionSegment,
	type TrackReferenceOrPlaceholder,
} from '@livekit/components-core';
import type { TranscriptionSegment } from 'livekit-client';
import { ref, watchEffect, type Ref } from 'vue';

import { useTrackSyncTime } from './useTrackSyncTime.ts';

export interface TrackTranscriptionOptions {
	readonly bufferSize?: number;
	// oxlint-disable-next-line typescript/no-deprecated
	readonly onTranscription?: (newSegments: TranscriptionSegment[]) => void;
}

export interface UseTrackTranscription {
	readonly segments: Ref<ReceivedTranscriptionSegment[]>;
}

export interface UseTrackTranscriptionProps {
	readonly trackRef: TrackReferenceOrPlaceholder | undefined;
	readonly options?: TrackTranscriptionOptions;
}

const TRACK_TRANSCRIPTION_DEFAULTS = {
	bufferSize: 100,
} as const satisfies TrackTranscriptionOptions;

export function useTrackTranscription(props: UseTrackTranscriptionProps): UseTrackTranscription {
	const segments = ref<ReceivedTranscriptionSegment[]>([]);

	// Not the value of now: the track reference of an agent arrives after the setup.
	const { data: syncTimestamps } = useTrackSyncTime({
		get trackRef() {
			return props.trackRef;
		},
	});

	// oxlint-disable-next-line typescript/no-deprecated
	function handleSegmentMessage(newSegments: TranscriptionSegment[]): void {
		try {
			// The options are read for each message, so that a change of them counts.
			const options = { ...TRACK_TRANSCRIPTION_DEFAULTS, ...props.options };

			options.onTranscription?.(newSegments);

			segments.value = dedupeSegments(
				segments.value,
				newSegments.map((segment) => addTimestampsToTranscription(segment, syncTimestamps.value)),
				options.bufferSize,
			);
		} catch (error) {
			log.error('Error handling transcription segments:', error);
		}
	}

	watchEffect((onCleanup) => {
		const publication = props.trackRef?.publication;

		if (publication === undefined) {
			return;
		}

		const subscription = trackTranscriptionObserver(publication).subscribe({
			next: (evt) => {
				handleSegmentMessage(...evt);
			},
			error: (error: unknown) => {
				log.error('Error in track transcription subscription:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseTrackTranscription = {
		segments,
	};

	return result;
}
