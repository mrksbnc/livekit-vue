import { useMaybeRoomContext } from '@/context';
import type { SetMediaDeviceOptions } from '@livekit/components-core';
import { createMediaDeviceObserver, setupDeviceSelector } from '@livekit/components-core';
import { Room, type LocalAudioTrack, type LocalVideoTrack } from 'livekit-client';
import { computed, ref, shallowRef, watchEffect, type Ref } from 'vue';

export type UseMediaDeviceSelectProps = {
  kind: MediaDeviceKind;
  room?: Room;
  track?: LocalAudioTrack | LocalVideoTrack;
  /**
   * this will call getUserMedia if the permissions are not yet given to enumerate the devices with device labels.
   * in some browsers multiple calls to getUserMedia result in multiple permission prompts.
   * It's generally advised only flip this to true, once a (preview) track has been acquired successfully with the
   * appropriate permissions.
   *
   * @see {@link MediaDeviceMenu}
   * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/enumerateDevices | MDN enumerateDevices}
   */
  requestPermissions?: boolean;
  onError?: (e: Error) => void;
};

export type UseMediaDeviceSelect = {
  devices: Ref<MediaDeviceInfo[]>;
  activeDeviceId: Ref<string | undefined>;
  /** Switches the device. Rejects when the device cannot be used. */
  setActiveMediaDevice: (deviceId: string, options?: SetMediaDeviceOptions) => Promise<void>;
};

export function useMediaDeviceSelect(props: UseMediaDeviceSelectProps): UseMediaDeviceSelect {
  // Read `props` lazily, so a reactive props object or getters keep the list in step.
  const { kind } = props;
  const onError = (error: Error): void => props.onError?.(error);
  const roomContext = useMaybeRoomContext();

  const devices = shallowRef<MediaDeviceInfo[]>([]);

  const room = computed<Room>(() => props.room ?? roomContext?.value ?? new Room());

  const activeDeviceId = ref<string | undefined>(room.value?.getActiveDevice(kind) ?? 'default');

  const deviceSelector = computed<ReturnType<typeof setupDeviceSelector>>(() =>
    setupDeviceSelector(kind, room.value, props.track),
  );

  async function setActiveMediaDevice(
    deviceId: string,
    options?: SetMediaDeviceOptions,
  ): Promise<void> {
    await deviceSelector.value.setActiveMediaDevice(deviceId, options);
  }

  watchEffect((onCleanup) => {
    const observer = createMediaDeviceObserver(kind, onError, props.requestPermissions);

    if (!observer) {
      return;
    }

    const subscription = observer.subscribe({
      next: (deviceList: MediaDeviceInfo[]) => {
        devices.value = deviceList;
      },
      error: (err) => {
        console.error('Error in media device observer:', err);
      },
    });

    onCleanup(() => subscription.unsubscribe());
  });

  watchEffect((onCleanup) => {
    const observable = deviceSelector.value.activeDeviceObservable;
    if (!observable) {
      return;
    }

    const subscription = observable.subscribe({
      next: (deviceId) => {
        if (deviceId) {
          activeDeviceId.value = deviceId;
        }
      },
      error: (err) => {
        console.error('Error in media device observer:', err);
      },
    });

    onCleanup(() => subscription.unsubscribe());
  });

  watchEffect((onCleanup) => {
    // Absent outside secure contexts and during SSR.
    if (typeof navigator === 'undefined' || !navigator.mediaDevices) return;
    const refreshDevices = () => {
      navigator.mediaDevices
        .enumerateDevices()
        .catch((e) => onError?.(e instanceof Error ? e : new Error(String(e))));
    };

    navigator.mediaDevices.addEventListener('devicechange', refreshDevices);
    onCleanup(() => navigator.mediaDevices.removeEventListener('devicechange', refreshDevices));
  });

  return {
    devices,
    activeDeviceId,
    setActiveMediaDevice,
  };
}
