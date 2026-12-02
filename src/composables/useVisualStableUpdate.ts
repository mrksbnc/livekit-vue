import { log, updatePages, type TrackReferenceOrPlaceholder } from '@livekit/components-core';
import {
	computed,
	ref,
	shallowRef,
	watch,
	watchEffect,
	type ComputedRef,
	type MaybeRef,
	type ShallowRef,
} from 'vue';

export interface UseVisualStableUpdateProps {
	readonly trackReferences: TrackReferenceOrPlaceholder[] | MaybeRef<TrackReferenceOrPlaceholder[]>;
	readonly maxItemsOnPage: number;
	readonly customSortFunction?: (
		trackReferences: TrackReferenceOrPlaceholder[],
	) => TrackReferenceOrPlaceholder[];
}

export interface UseVisualStableUpdate {
	readonly isLayoutChanged: ComputedRef<boolean>;
	readonly sortedTrackReferences: ComputedRef<TrackReferenceOrPlaceholder[]>;
	readonly updatedTrackReferences: ShallowRef<TrackReferenceOrPlaceholder[]>;
}

export function useVisualStableUpdate(props: UseVisualStableUpdateProps): UseVisualStableUpdate {
	const lastMaxItemsOnPage = ref<number>(-1);
	const lastTrackRefs = shallowRef<TrackReferenceOrPlaceholder[]>([]);

	const trackReferences = computed<TrackReferenceOrPlaceholder[]>(() => {
		return 'value' in props.trackReferences ? props.trackReferences.value : props.trackReferences;
	});

	const isLayoutChanged = computed<boolean>(() => {
		return props.maxItemsOnPage !== lastMaxItemsOnPage.value;
	});

	const sortedTrackReferences = computed<TrackReferenceOrPlaceholder[]>(() => {
		return props.customSortFunction === undefined
			? trackReferences.value
			: props.customSortFunction(trackReferences.value);
	});

	const updatedTrackReferences = shallowRef<TrackReferenceOrPlaceholder[]>([
		...sortedTrackReferences.value,
	]);

	function updateTrackReferences(): void {
		if (!isLayoutChanged.value) {
			try {
				updatedTrackReferences.value = updatePages(
					lastTrackRefs.value,
					sortedTrackReferences.value,
					props.maxItemsOnPage,
				);
			} catch (error) {
				log.error('Error while running updatePages(): ', error);
			}
		}

		if (isLayoutChanged.value) {
			lastTrackRefs.value = sortedTrackReferences.value;
		} else {
			lastTrackRefs.value = updatedTrackReferences.value;
		}

		lastMaxItemsOnPage.value = props.maxItemsOnPage;
	}

	watchEffect(() => {
		if (isLayoutChanged.value) {
			updateTrackReferences();
		}
	});

	watch([() => props.maxItemsOnPage, trackReferences], () => {
		updateTrackReferences();
	});

	const result: UseVisualStableUpdate = {
		isLayoutChanged,
		sortedTrackReferences,
		updatedTrackReferences,
	};

	return result;
}
