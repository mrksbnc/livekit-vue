import {
	getTrackByIdentifier,
	isTrackReference,
	log,
	setupMediaTrack,
	type TrackIdentifier,
} from '@livekit/components-core';
import { Track, type TrackPublication } from 'livekit-client';
import {
	computed,
	ref,
	shallowRef,
	unref,
	watch,
	watchEffect,
	type HTMLAttributes,
	type MaybeRef,
	type Ref,
	type ShallowRef,
} from 'vue';

export interface UseMediaTrackOptions {
	readonly element?: MaybeRef<HTMLMediaElement | null | undefined>;
	readonly props?: HTMLAttributes;
}

export const TRACK_ORIENTATION = {
	LANDSCAPE: 'landscape',
	PORTRAIT: 'portrait',
	UNKNOWN: 'unknown',
} as const;

export type TrackOrientation = (typeof TRACK_ORIENTATION)[keyof typeof TRACK_ORIENTATION];

export interface MediaTrackAttributes {
	readonly 'data-lk-local-participant': boolean;
	readonly 'data-lk-source': Track.Source;
	readonly 'data-lk-orientation': TrackOrientation;
}

export interface UseMediaTrackBySourceOrName {
	readonly publication: ShallowRef<TrackPublication | undefined>;
	readonly isMuted: Ref<boolean>;
	readonly isSubscribed: Ref<boolean>;
	readonly track: ShallowRef<Track | undefined>;
	readonly attributes: Ref<MediaTrackAttributes>;
}

export interface UseMediaTrackBySourceOrNameProps {
	readonly observerOptions: TrackIdentifier;
	readonly options: UseMediaTrackOptions;
}

function detachTrack(track: Track, element: HTMLMediaElement): void {
	try {
		track.detach(element);
	} catch (error) {
		log.error('Error detaching track from element:', error);
	}
}

export function useMediaTrackBySourceOrName(
	props: UseMediaTrackBySourceOrNameProps,
): UseMediaTrackBySourceOrName {
	const publication = shallowRef<TrackPublication | undefined>(
		getTrackByIdentifier(props.observerOptions),
	);
	const isMuted = ref<boolean>(publication.value?.isMuted ?? false);
	const isSubscribed = ref<boolean>(publication.value?.isSubscribed ?? false);
	const track = shallowRef<Track | undefined>(publication.value?.track);
	const orientation = ref<TrackOrientation>(TRACK_ORIENTATION.LANDSCAPE);
	const previousElement = ref<HTMLMediaElement | null>(null);

	const deps = computed<(string | undefined)[]>(() => {
		const { participant, source } = props.observerOptions;
		const trackSid = isTrackReference(props.observerOptions)
			? props.observerOptions.publication.trackSid
			: undefined;

		return [participant.sid, participant.identity, source, trackSid];
	});

	const mediaTrack = computed<ReturnType<typeof setupMediaTrack>>(() => {
		return setupMediaTrack(props.observerOptions);
	});

	const attributes = computed<MediaTrackAttributes>(() => {
		return {
			'data-lk-local-participant': props.observerOptions.participant.isLocal,
			'data-lk-source': publication.value?.source ?? Track.Source.Unknown,
			'data-lk-orientation':
				publication.value?.kind === Track.Kind.Video
					? orientation.value
					: TRACK_ORIENTATION.UNKNOWN,
		};
	});

	watch(
		[deps, mediaTrack],
		([, currentMediaTrack], _previous, onCleanup) => {
			const subscription = currentMediaTrack.trackObserver.subscribe((pub) => {
				publication.value = pub;
				isMuted.value = pub?.isMuted ?? false;
				isSubscribed.value = pub?.isSubscribed ?? false;
				track.value = pub?.track;
			});

			onCleanup(() => {
				subscription.unsubscribe();
			});
		},
		{ immediate: true },
	);

	watchEffect((onCleanup) => {
		const currentTrack = track.value;
		const element = unref(props.options.element) ?? null;

		if (currentTrack !== undefined) {
			if (previousElement.value !== null) {
				detachTrack(currentTrack, previousElement.value);
			}

			if (
				element !== null &&
				!(props.observerOptions.participant.isLocal && currentTrack.kind === Track.Kind.Audio)
			) {
				currentTrack.attach(element);
			}
		}

		previousElement.value = element;

		onCleanup(() => {
			if (previousElement.value !== null && currentTrack !== undefined) {
				detachTrack(currentTrack, previousElement.value);
			}
		});
	});

	watchEffect(() => {
		const dimensions = publication.value?.dimensions;

		if (dimensions === undefined || dimensions.width === 0 || dimensions.height === 0) {
			return;
		}

		orientation.value =
			dimensions.width > dimensions.height
				? TRACK_ORIENTATION.LANDSCAPE
				: TRACK_ORIENTATION.PORTRAIT;
	});

	const result: UseMediaTrackBySourceOrName = {
		publication,
		isMuted,
		isSubscribed,
		track,
		attributes,
	};

	return result;
}
