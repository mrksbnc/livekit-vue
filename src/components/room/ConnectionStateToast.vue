<script setup lang="ts">
import SpinnerIcon from '@/components/icons/SpinnerIcon.vue';
import type { LkStyleProps } from '@/components/style';
import { useConnectionState } from '@/composables/useConnectionState';
import { ConnectionState, type Room } from 'livekit-client';
import { computed } from 'vue';
import Toast from './Toast.vue';

export type ConnectionStateToastProps = LkStyleProps & {
  /** The room whose state to show. Defaults to the room from the context. */
  room?: Room;
};

const props = defineProps<ConnectionStateToastProps>();

const { connectionState } = useConnectionState({ room: props.room });

const notification = computed<{ label: string; busy: boolean } | undefined>(() => {
  switch (connectionState.value) {
    case ConnectionState.Reconnecting:
    case ConnectionState.SignalReconnecting:
      return { label: 'Reconnecting', busy: true };
    case ConnectionState.Connecting:
      return { label: 'Connecting', busy: true };
    case ConnectionState.Disconnected:
      return { label: 'Disconnected', busy: false };
    default:
      return undefined;
  }
});
</script>

<template>
  <Toast
    v-if="notification"
    :size="size"
    :unstyled="unstyled"
    :class="{ 'lk-toast-connection-state': !unstyled }"
    :data-lk-connection-state="connectionState"
  >
    <SpinnerIcon v-if="notification.busy" />
    {{ notification.label }}
  </Toast>
</template>
