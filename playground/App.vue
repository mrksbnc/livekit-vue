<template>
  <main class="playground">
    <p>Connection state: {{ connectionState }}</p>
  </main>
</template>

<script setup lang="ts">
import { useProvideRoomContext } from '@/index';
import { ConnectionState, Room } from 'livekit-client';
import { shallowRef } from 'vue';

useProvideRoomContext(new Room({ adaptiveStream: true }));

const connectionState = shallowRef(ConnectionState.Disconnected);
</script>

<style scoped>
.playground {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
}
</style>
