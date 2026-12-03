import {
	getTrackReferenceId,
	isPlaceholderReplacement,
	isTrackReference,
	isTrackReferencePlaceholder,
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
	/**
	 * The page that is on screen, from 1. Default: 1. When it is another page than the first, its
	 * tracks keep their place, and the other tracks change places around them.
	 */
	readonly visiblePage?: number;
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

function isSameTile(a: TrackReferenceOrPlaceholder, b: TrackReferenceOrPlaceholder): boolean {
	return (
		getTrackReferenceId(a) === getTrackReferenceId(b) ||
		(isTrackReferencePlaceholder(a) && isTrackReference(b) && isPlaceholderReplacement(a, b))
	);
}

/** Orders the tracks, and moves as few tiles as it can when the order changes. */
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

	function updateAroundVisiblePage(): TrackReferenceOrPlaceholder[] {
		const current = updatedTrackReferences.value;
		const next = sortedTrackReferences.value;
		const size = props.maxItemsOnPage;
		const start = ((props.visiblePage ?? 1) - 1) * size;

		if (start <= 0) {
			return updatePages(current, next, size);
		}

		const kept = current
			.slice(start, start + size)
			.map((track) => next.find((candidate) => isSameTile(track, candidate)))
			.filter((track) => track !== undefined);
		const others = updatePages(
			current.filter((track) => !kept.some((other) => isSameTile(track, other))),
			next.filter((track) => !kept.includes(track)),
			size,
		);

		return [...others.slice(0, start), ...kept, ...others.slice(start)];
	}

	function updateTrackReferences(): void {
		if (isLayoutChanged.value) {
			updatedTrackReferences.value = sortedTrackReferences.value;
		} else {
			try {
				updatedTrackReferences.value = updateAroundVisiblePage();
			} catch (error) {
				log.error('Error while running updatePages(): ', error);
			}
		}

		lastMaxItemsOnPage.value = props.maxItemsOnPage;
	}

	watch(
		[() => props.maxItemsOnPage, () => props.visiblePage, sortedTrackReferences],
		updateTrackReferences,
		{
			immediate: true,
		},
	);

	const result: UseVisualStableUpdate = {
		isLayoutChanged,
		sortedTrackReferences,
		updatedTrackReferences,
	};

	return result;
}
