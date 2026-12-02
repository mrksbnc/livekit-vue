<template>
  <main class="playground">
    <div class="playground-controls">
      <TrackToggle :source="Track.Source.Camera" :show-icon="true" :initial-state="false" />
      <TrackToggle :source="Track.Source.Microphone" :show-icon="true" :initial-state="false" />
      <DisconnectButton />
    </div>
  </main>
</template>

<script setup lang="ts">
import { DisconnectButton, TrackToggle, useProvideRoomContext } from '@/index';
import { Room, Track } from 'livekit-client';

useProvideRoomContext(new Room({ adaptiveStream: true }));
</script>

<style scoped>
.playground {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
}

.playground-controls {
  display: flex;
  gap: 0.5rem;
}
</style>
