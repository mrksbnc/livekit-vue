import {
	log,
	trackSyncTimeObserver,
	type TrackReferenceOrPlaceholder,
} from '@livekit/components-core';
import { computed, ref, watch, watchEffect, type Ref } from 'vue';

export interface UseTrackSyncTimeData {
	readonly timestamp: number;
	readonly rtpTimestamp: number | undefined;
}

export interface UseTrackSyncTime {
	readonly data: Ref<UseTrackSyncTimeData>;
}

export interface UseTrackSyncTimeProps {
	readonly trackRef: TrackReferenceOrPlaceholder | undefined;
}

export function useTrackSyncTime(props: UseTrackSyncTimeProps): UseTrackSyncTime {
	const data = ref<UseTrackSyncTimeData>({
		timestamp: Date.now(),
		rtpTimestamp: props.trackRef?.publication?.track?.rtpTimestamp,
	});

	const observable = computed<ReturnType<typeof trackSyncTimeObserver> | undefined>(() => {
		const track = props.trackRef?.publication?.track;

		if (track === undefined) {
			return undefined;
		}

		try {
			return trackSyncTimeObserver(track);
		} catch (error) {
			log.error('Failed to create track sync time observer:', error);

			return undefined;
		}
	});

	// The time of a track that arrives later, or that takes the place of another, counts from
	// now, until its first sync.
	watch(
		() => props.trackRef?.publication?.track,
		(track) => {
			data.value = { timestamp: Date.now(), rtpTimestamp: track?.rtpTimestamp };
		},
	);

	watchEffect((onCleanup) => {
		const currentObservable = observable.value;

		if (currentObservable === undefined) {
			return;
		}

		try {
			const subscription = currentObservable.subscribe({
				next: (timestamp) => {
					data.value = {
						timestamp,
						rtpTimestamp: props.trackRef?.publication?.track?.rtpTimestamp,
					};
				},
				error: (error: unknown) => {
					log.error('Error in track sync time subscription:', error);
				},
			});

			onCleanup(() => {
				subscription.unsubscribe();
			});
		} catch (error) {
			log.error('Failed to subscribe to track sync time:', error);
		}
	});

	const result: UseTrackSyncTime = {
		data,
	};

	return result;
}
