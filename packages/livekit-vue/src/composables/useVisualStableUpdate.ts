import {
	log,
	sortTrackReferences,
	updatePages,
	type TrackReferenceOrPlaceholder,
} from '@livekit/components-core';
import {
	computed,
	ref,
	shallowRef,
	watch,
	type ComputedRef,
	type MaybeRef,
	type ShallowRef,
} from 'vue';

export interface UseVisualStableUpdateProps {
	readonly trackReferences: TrackReferenceOrPlaceholder[] | MaybeRef<TrackReferenceOrPlaceholder[]>;
	readonly maxItemsOnPage: number;
	/** Orders the tracks. Default: `sortTrackReferences` of `@livekit/components-core`. */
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

	const trackReferences = computed<TrackReferenceOrPlaceholder[]>(() => {
		return 'value' in props.trackReferences ? props.trackReferences.value : props.trackReferences;
	});

	const isLayoutChanged = computed<boolean>(() => {
		return props.maxItemsOnPage !== lastMaxItemsOnPage.value;
	});

	const sortedTrackReferences = computed<TrackReferenceOrPlaceholder[]>(() => {
		const sort = props.customSortFunction ?? sortTrackReferences;

		return sort(trackReferences.value);
	});

	const updatedTrackReferences = shallowRef<TrackReferenceOrPlaceholder[]>([
		...sortedTrackReferences.value,
	]);

	function updateTrackReferences(): void {
		if (isLayoutChanged.value) {
			updatedTrackReferences.value = sortedTrackReferences.value;
		} else {
			try {
				updatedTrackReferences.value = updatePages(
					updatedTrackReferences.value,
					sortedTrackReferences.value,
					props.maxItemsOnPage,
				);
			} catch (error) {
				log.error('Error while running updatePages(): ', error);
			}
		}

		lastMaxItemsOnPage.value = props.maxItemsOnPage;
	}

	watch([() => props.maxItemsOnPage, sortedTrackReferences], updateTrackReferences, {
		immediate: true,
	});

	const result: UseVisualStableUpdate = {
		isLayoutChanged,
		sortedTrackReferences,
		updatedTrackReferences,
	};

	return result;
}
