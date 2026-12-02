<script setup lang="ts">
import MediaDeviceSelect from '@/components/controls/MediaDeviceSelect.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { computeMenuPosition, wasClickOutside } from '@livekit/components-core';
import { useEventListener } from '@vueuse/core';
import type { LocalAudioTrack, LocalVideoTrack } from 'livekit-client';
import { ref, useTemplateRef, watch, watchEffect } from 'vue';

export type MediaDeviceMenuProps = LkStyleProps & {
  /** The kind of device to list. Lists audio and video inputs when unset. */
  kind?: MediaDeviceKind;
  /** The device to switch to when the menu mounts. Needs `kind`. */
  initialSelection?: string;
  /** Local tracks to switch, in place of the room's devices. */
  tracks?: Partial<Record<MediaDeviceKind, LocalAudioTrack | LocalVideoTrack | undefined>>;
  /**
   * Asks for media permission to read device labels before the menu first opens. Opening the
   * menu asks anyway. Some browsers prompt again for each request.
   */
  requestPermissions?: boolean;
  /** Disables the button and leaves the menu out. */
  disabled?: boolean;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MediaDeviceMenuProps>(), {
  kind: undefined,
  initialSelection: undefined,
  tracks: undefined,
  requestPermissions: false,
  disabled: false,
});

/** Whether the menu is open. Bind it with `v-model:open` to open it from outside. */
const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{ activeDeviceChange: [kind: MediaDeviceKind, deviceId: string] }>();

defineSlots<{
  /** The button label. */
  default?: (props: { open: boolean }) => unknown;
}>();

const button = useTemplateRef<HTMLButtonElement>('button');
const menu = useTemplateRef<HTMLDivElement>('menu');

// Device labels need media permission, so ask only once the user opens the menu.
const needPermissions = ref<boolean>(props.requestPermissions);
watch(
  open,
  (isOpen) => {
    if (isOpen) needPermissions.value = true;
  },
  { immediate: true },
);

watchEffect((onCleanup) => {
  if (!open.value || !button.value || !menu.value) return;
  const target = menu.value;
  const cleanup = computeMenuPosition(button.value, target, (x, y) => {
    Object.assign(target.style, { left: `${x}px`, top: `${y}px` });
  });
  onCleanup(cleanup);
});

useEventListener(
  () => (typeof document === 'undefined' ? undefined : document),
  'click',
  (event: MouseEvent) => {
    if (!open.value || !menu.value || !button.value) return;
    if (button.value.contains(event.target as Node)) return;
    if (wasClickOutside(menu.value, event)) open.value = false;
  },
);

function handleActiveDeviceChange(kind: MediaDeviceKind, deviceId: string | undefined): void {
  if (deviceId === undefined) return;
  open.value = false;
  emit('activeDeviceChange', kind, deviceId);
}

const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-button-menu']);
const menuAttrs = useStyleAttrs(props, () => ['lk-device-menu']);
</script>

<template>
  <button
    ref="button"
    type="button"
    v-bind="$attrs"
    :class="styleAttrs.class"
    :data-lk-size="styleAttrs['data-lk-size']"
    :aria-pressed="open"
    aria-haspopup="listbox"
    :disabled="disabled"
    @click="open = !open"
  >
    <slot :open="open" />
  </button>
  <!-- Rendered only when enabled, so a disabled menu never asks for permissions. -->
  <div
    v-if="!disabled"
    ref="menu"
    v-bind="menuAttrs"
    :data-lk-open="open"
    :style="{ visibility: open ? 'visible' : 'hidden' }"
  >
    <MediaDeviceSelect
      v-if="kind"
      :kind="kind"
      :initial-selection="initialSelection"
      :track="tracks?.[kind]"
      :request-permissions="needPermissions"
      :unstyled="unstyled"
      @update:active-device-id="handleActiveDeviceChange(kind, $event)"
    />
    <template v-else>
      <div class="lk-device-menu-heading">Audio inputs</div>
      <MediaDeviceSelect
        kind="audioinput"
        :track="tracks?.audioinput"
        :request-permissions="needPermissions"
        :unstyled="unstyled"
        @update:active-device-id="handleActiveDeviceChange('audioinput', $event)"
      />
      <div class="lk-device-menu-heading">Video inputs</div>
      <MediaDeviceSelect
        kind="videoinput"
        :track="tracks?.videoinput"
        :request-permissions="needPermissions"
        :unstyled="unstyled"
        @update:active-device-id="handleActiveDeviceChange('videoinput', $event)"
      />
    </template>
  </div>
</template>
