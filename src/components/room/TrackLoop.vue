<script setup lang="ts">
import TrackRefContextProvider from '@/components/context/TrackRefContextProvider.vue';
import { getTrackReferenceId, type TrackReferenceOrPlaceholder } from '@livekit/components-core';

export type TrackLoopProps = {
  /** The track references to loop over, such as `trackReferences` from `useTracks`. */
  tracks: TrackReferenceOrPlaceholder[];
};

defineProps<TrackLoopProps>();

defineSlots<{ default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown }>();
</script>

<template>
  <TrackRefContextProvider
    v-for="trackRef in tracks"
    :key="getTrackReferenceId(trackRef)"
    :track-ref="trackRef"
  >
    <slot :track-ref="trackRef" />
  </TrackRefContextProvider>
</template>
