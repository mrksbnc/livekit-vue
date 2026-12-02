<script setup lang="ts">
import { useProvideRoomContext } from '@/context/room.context';
import type { Room } from 'livekit-client';
import { watch } from 'vue';

const props = defineProps<{
  /** The room to provide to the components inside. */
  room: Room;
}>();

defineSlots<{ default?: () => unknown }>();

const context = useProvideRoomContext(props.room);
watch(
  () => props.room,
  (room) => {
    context.value = room;
  },
);
</script>

<template>
  <slot />
</template>
