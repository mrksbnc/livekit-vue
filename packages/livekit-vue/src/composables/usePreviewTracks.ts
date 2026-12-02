import {
	createLocalTracks,
	Track,
	type AudioCaptureOptions,
	type LocalAudioTrack,
	type LocalTrack,
	type LocalVideoTrack,
	type VideoCaptureOptions,
} from 'livekit-client';
import {
	computed,
	getCurrentScope,
	onScopeDispose,
	ref,
	shallowRef,
	watch,
	type ComputedRef,
	type Ref,
	type ShallowRef,
} from 'vue';

export interface UsePreviewTracksProps {
	readonly audio?: boolean | AudioCaptureOptions;
	readonly video?: boolean | VideoCaptureOptions;
	readonly onError?: (error: Error) => void;
}

export interface UsePreviewTracks {
	readonly tracks: ShallowRef<LocalTrack[]>;
	readonly audioTrack: ComputedRef<LocalAudioTrack | undefined>;
	readonly videoTrack: ComputedRef<LocalVideoTrack | undefined>;
	readonly isLoading: Ref<boolean>;
	readonly error: Ref<Error | null>;
}

function isLocalAudioTrack(track: LocalTrack): track is LocalAudioTrack {
	return track.kind === Track.Kind.Audio;
}

function isLocalVideoTrack(track: LocalTrack): track is LocalVideoTrack {
	return track.kind === Track.Kind.Video;
}

function getProcessorName(value: unknown): unknown {
	if (typeof value !== 'object' || value === null || !('name' in value)) {
		return undefined;
	}

	return value.name;
}

function replaceProcessor(key: string, value: unknown): unknown {
	return key === 'processor' ? getProcessorName(value) : value;
}

function stopAll(tracks: LocalTrack[]): void {
	for (const track of tracks) {
		track.stop();
	}
}

export function usePreviewTracks(props: UsePreviewTracksProps = {}): UsePreviewTracks {
	const isLoading = ref<boolean>(false);
	const error = ref<Error | null>(null);
	const tracks = shallowRef<LocalTrack[]>([]);

	const audioTrack = computed<LocalAudioTrack | undefined>(() => {
		return tracks.value.find(isLocalAudioTrack);
	});

	const videoTrack = computed<LocalVideoTrack | undefined>(() => {
		return tracks.value.find(isLocalVideoTrack);
	});

	function stopTracks(): void {
		stopAll(tracks.value);
		tracks.value = [];
	}

	watch(
		() => {
			return JSON.stringify(
				{ audio: props.audio ?? true, video: props.video ?? true },
				replaceProcessor,
			);
		},
		(_options, _previous, onCleanup) => {
			let canceled = false;

			onCleanup(() => {
				canceled = true;
			});

			stopTracks();

			const audio = props.audio ?? true;
			const video = props.video ?? true;

			if (audio === false && video === false) {
				isLoading.value = false;

				return;
			}

			isLoading.value = true;
			error.value = null;

			createLocalTracks({ audio, video })
				.then((created) => {
					if (canceled) {
						stopAll(created);

						return;
					}

					tracks.value = created;
				})
				.catch((err: unknown) => {
					if (canceled) {
						return;
					}

					const createError =
						err instanceof Error ? err : new Error('Unknown error creating local tracks');
					error.value = createError;
					props.onError?.(createError);
				})
				.finally(() => {
					if (!canceled) {
						isLoading.value = false;
					}
				});
		},
		{ immediate: true },
	);

	if (getCurrentScope() !== undefined) {
		onScopeDispose(stopTracks);
	}

	const result: UsePreviewTracks = {
		tracks,
		audioTrack,
		videoTrack,
		isLoading,
		error,
	};

	return result;
}
