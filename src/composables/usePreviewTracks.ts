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

export type UsePreviewTracksProps = {
  /** Whether to create a microphone track, or the options to create it with. */
  audio?: boolean | AudioCaptureOptions;
  /** Whether to create a camera track, or the options to create it with. */
  video?: boolean | VideoCaptureOptions;
  onError?: (error: Error) => void;
};

export type UsePreviewTracks = {
  tracks: ShallowRef<LocalTrack<Track.Kind>[]>;
  audioTrack: ComputedRef<LocalAudioTrack | undefined>;
  videoTrack: ComputedRef<LocalVideoTrack | undefined>;
  isLoading: Ref<boolean>;
  error: Ref<Error | null>;
};

/**
 * Creates local tracks to preview before joining a room, such as in a pre-join screen.
 *
 * The props are read inside a watcher, so passing reactive props recreates the tracks when the
 * selected device or an enabled flag changes. The previous tracks are stopped first, and every
 * track is stopped when the effect scope of the caller is disposed.
 */
export function usePreviewTracks(props: UsePreviewTracksProps = {}): UsePreviewTracks {
  const isLoading = ref<boolean>(false);
  const error = ref<Error | null>(null);
  const tracks = shallowRef<LocalTrack<Track.Kind>[]>([]);

  const audioTrack = computed<LocalAudioTrack | undefined>(
    () => tracks.value.find((t) => t.kind === Track.Kind.Audio) as LocalAudioTrack | undefined,
  );
  const videoTrack = computed<LocalVideoTrack | undefined>(
    () => tracks.value.find((t) => t.kind === Track.Kind.Video) as LocalVideoTrack | undefined,
  );

  function stopTracks(): void {
    for (const track of tracks.value) {
      track.stop();
    }
    tracks.value = [];
  }

  watch(
    // A processor holds live state, so it is keyed by name.
    () =>
      JSON.stringify({ audio: props.audio ?? true, video: props.video ?? true }, (key, value) =>
        key === 'processor' ? (value as { name?: string } | undefined)?.name : value,
      ),
    (_options, _previous, onCleanup) => {
      let canceled = false;
      onCleanup(() => {
        canceled = true;
      });

      stopTracks();

      const audio = props.audio ?? true;
      const video = props.video ?? true;
      if (!audio && !video) {
        isLoading.value = false;
        return;
      }

      isLoading.value = true;
      error.value = null;

      createLocalTracks({ audio, video })
        .then((created) => {
          if (canceled) {
            created.forEach((t) => t.stop());
            return;
          }
          tracks.value = created;
        })
        .catch((err: unknown) => {
          if (canceled) return;
          const e = err instanceof Error ? err : new Error('Unknown error creating local tracks');
          error.value = e;
          props.onError?.(e);
        })
        .finally(() => {
          if (!canceled) {
            isLoading.value = false;
          }
        });
    },
    { immediate: true },
  );

  if (getCurrentScope()) {
    onScopeDispose(stopTracks);
  }

  return {
    tracks,
    audioTrack,
    videoTrack,
    isLoading,
    error,
  };
}
