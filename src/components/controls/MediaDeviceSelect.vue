<script setup lang="ts">
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useMediaDeviceSelect } from '@/composables/useMediaDeviceSelect';
import { useMaybeRoomContext } from '@/context/room.context';
import { RoomEvent, type LocalAudioTrack, type LocalVideoTrack } from 'livekit-client';
import { computed, onMounted, watch } from 'vue';

export type MediaDeviceSelectProps = LkStyleProps & {
  /** The kind of device to list. */
  kind: MediaDeviceKind;
  /** The device to switch to when the list mounts. */
  initialSelection?: string;
  /** Requires the browser to use exactly the chosen device. Defaults to true. */
  exactMatch?: boolean;
  /** A local track to switch, in place of the room's devices. */
  track?: LocalAudioTrack | LocalVideoTrack;
  /**
   * Asks for media permission to read device labels. Turn it on only after a track has been
   * acquired, because some browsers prompt again for each request.
   */
  requestPermissions?: boolean;
};

const props = withDefaults(defineProps<MediaDeviceSelectProps>(), {
  initialSelection: undefined,
  exactMatch: true,
  track: undefined,
  requestPermissions: undefined,
});

/** The active device ID. Bind it with `v-model:active-device-id` to switch from outside. */
const activeDeviceModel = defineModel<string | undefined>('activeDeviceId');

const emit = defineEmits<{
  deviceListChange: [devices: MediaDeviceInfo[]];
  deviceSelectError: [error: Error];
  error: [error: Error];
}>();

defineSlots<{
  /** Renders one device. Call `select` to switch to it. */
  default?: (props: { device: MediaDeviceInfo; active: boolean; select: () => void }) => unknown;
}>();

const room = useMaybeRoomContext();

function handleError(error: Error): void {
  // The room has no other way to raise a device error, so emit it on the room's behalf.
  room?.value?.emit(RoomEvent.MediaDevicesError, error);
  emit('error', error);
}

const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({
  kind: props.kind,
  room: room?.value,
  get track() {
    return props.track;
  },
  get requestPermissions() {
    return props.requestPermissions;
  },
  onError: handleError,
});

async function select(deviceId: string): Promise<void> {
  try {
    await setActiveMediaDevice(deviceId, { exact: props.exactMatch });
  } catch (error) {
    emit('deviceSelectError', error instanceof Error ? error : new Error(String(error)));
  }
}

onMounted(() => {
  const initial = props.initialSelection ?? activeDeviceModel.value;
  if (initial !== undefined) {
    void select(initial);
  }
});

watch(devices, (list) => emit('deviceListChange', list));
watch(activeDeviceId, (deviceId) => {
  activeDeviceModel.value = deviceId;
});
watch(activeDeviceModel, (deviceId) => {
  if (deviceId !== undefined && deviceId !== activeDeviceId.value) {
    void select(deviceId);
  }
});

const hasDefault = computed<boolean>(() =>
  devices.value.some((info) => info.label.toLowerCase().startsWith('default')),
);

function isActive(deviceId: string, index: number): boolean {
  return (
    deviceId === activeDeviceId.value ||
    (!hasDefault.value && index === 0 && activeDeviceId.value === 'default')
  );
}

const styleAttrs = useStyleAttrs(props, () => ['lk-list', 'lk-media-device-select']);
</script>

<template>
  <ul v-bind="styleAttrs" role="listbox">
    <li
      v-for="(device, index) in devices"
      :id="device.deviceId"
      :key="device.deviceId"
      :data-lk-active="isActive(device.deviceId, index)"
      :aria-selected="isActive(device.deviceId, index)"
      role="option"
    >
      <slot
        :device="device"
        :active="isActive(device.deviceId, index)"
        :select="() => select(device.deviceId)"
      >
        <button type="button" class="lk-button" @click="select(device.deviceId)">
          {{ device.label }}
        </button>
      </slot>
    </li>
  </ul>
</template>
