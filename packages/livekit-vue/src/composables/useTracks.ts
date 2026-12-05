import {
	isSourcesWithOptions,
	isSourceWitOptions,
	log,
	trackReferencesObservable,
	type SourcesArray,
	type TrackReference,
	type TrackReferenceOrPlaceholder,
	type TrackReferencePlaceholder,
	type TrackSourceWithOptions,
} from '@livekit/components-core';
import { Track, type Participant, type Room, type RoomEvent } from 'livekit-client';
import { computed, shallowRef, watchEffect, type ComputedRef, type ShallowRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseTracksOptions {
	readonly updateOnlyOn?: RoomEvent[];
	readonly onlySubscribed?: boolean;
	readonly room?: Room;
}

export interface UseTracks<T extends SourcesArray = Track.Source[]> {
	readonly trackReferences: T extends Track.Source[]
		? ShallowRef<TrackReference[]>
		: T extends TrackSourceWithOptions[]
			? ComputedRef<TrackReferenceOrPlaceholder[]>
			: never;
}

export interface RequiredPlaceholdersProps {
	readonly sources: SourcesArray;
	readonly participants: Participant[];
}

const DEFAULT_SOURCES: Track.Source[] = [
	Track.Source.Camera,
	Track.Source.Microphone,
	Track.Source.ScreenShare,
	Track.Source.ScreenShareAudio,
	Track.Source.Unknown,
];

function difference<T>(setA: Set<T>, setB: Set<T>): Set<T> {
	const result = new Set(setA);

	for (const elem of setB) {
		result.delete(elem);
	}

	return result;
}

function hasTrackReference(
	trackReferences: TrackReferenceOrPlaceholder[],
	participant: Participant,
	source: Track.Source,
): boolean {
	return trackReferences.some(({ participant: p, publication }) => {
		return participant.identity === p.identity && publication?.source === source;
	});
}

function addPlaceholders(
	trackReferences: TrackReferenceOrPlaceholder[],
	participant: Participant,
	sources: Track.Source[],
): void {
	for (const source of sources) {
		if (hasTrackReference(trackReferences, participant, source)) {
			continue;
		}

		log.debug(`Add ${source} placeholder for participant ${participant.identity}.`);

		const placeholder: TrackReferencePlaceholder = {
			participant,
			source,
		};

		trackReferences.push(placeholder);
	}
}

export function requiredPlaceholders(
	props: RequiredPlaceholdersProps,
): Map<Participant['identity'], Track.Source[]> {
	const placeholderMap = new Map<Participant['identity'], Track.Source[]>();

	if (!isSourcesWithOptions(props.sources)) {
		return placeholderMap;
	}

	const sourcesThatNeedPlaceholder = props.sources
		.filter((sourceWithOption) => sourceWithOption.withPlaceholder)
		.map((sourceWithOption) => sourceWithOption.source);

	for (const participant of props.participants) {
		const sourcesOfSubscribedTracks = participant
			.getTrackPublications()
			.map((pub) => pub.track?.source)
			.filter((trackSource): trackSource is Track.Source => trackSource !== undefined);
		const placeholderNeededForThisParticipant = Array.from(
			difference(new Set(sourcesThatNeedPlaceholder), new Set(sourcesOfSubscribedTracks)),
		);

		if (placeholderNeededForThisParticipant.length > 0) {
			placeholderMap.set(participant.identity, placeholderNeededForThisParticipant);
		}
	}

	return placeholderMap;
}

export function useTracks(sources?: undefined, options?: UseTracksOptions): UseTracks;
export function useTracks<T extends SourcesArray>(
	sources: T,
	options?: UseTracksOptions,
): UseTracks<T>;
export function useTracks(
	sources: SourcesArray = DEFAULT_SOURCES,
	options: UseTracksOptions = {},
): UseTracks | UseTracks<TrackSourceWithOptions[]> {
	const room = useEnsureRoomContext(options.room);
	const participants = shallowRef<Participant[]>([]);
	const trackReferences = shallowRef<TrackReference[]>([]);

	const computedSources = computed<Track.Source[]>(() => {
		return sources.map((s) => (isSourceWitOptions(s) ? s.source : s));
	});

	watchEffect((onCleanup) => {
		const subscription = trackReferencesObservable(room.value, computedSources.value, {
			additionalRoomEvents: options.updateOnlyOn,
			onlySubscribed: options.onlySubscribed,
		}).subscribe({
			next: (data) => {
				log.debug('Updating track references:', data);
				trackReferences.value = data.trackReferences;
				participants.value = data.participants;
			},
			error: (error: unknown) => {
				log.error('Error in track references subscription:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	if (!isSourcesWithOptions(sources)) {
		const result: UseTracks = {
			trackReferences,
		};

		return result;
	}

	const trackReferencesWithPlaceholders = computed<TrackReferenceOrPlaceholder[]>(() => {
		const requirePlaceholder = requiredPlaceholders({
			sources,
			participants: participants.value,
		});
		const references: TrackReferenceOrPlaceholder[] = [...trackReferences.value];

		for (const participant of participants.value) {
			const sourcesToAddPlaceholder = requirePlaceholder.get(participant.identity);

			if (sourcesToAddPlaceholder !== undefined) {
				addPlaceholders(references, participant, sourcesToAddPlaceholder);
			}
		}

		return references;
	});

	const result: UseTracks<TrackSourceWithOptions[]> = {
		trackReferences: trackReferencesWithPlaceholders,
	};

	return result;
}
