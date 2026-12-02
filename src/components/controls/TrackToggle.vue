<template>
  <button class="lk-button" :data-lk-enabled="enabled" @click="handleOnClick">
    <span v-if="showIcon">
      <TrackIcon :enabled="enabled" :source="source" class="lk-icon" />
    </span>
  </button>
</template>

<script setup lang="ts">
import TrackIcon from '@/components/icons/TrackIcon.vue';
import { useTrackToggle } from '@/composables';
import { computed } from 'vue';
import type { TrackToggleProps } from './track_toggle';

const props = defineProps<TrackToggleProps>();

const trackToggleProps = useTrackToggle(props);
const enabled = computed(() => trackToggleProps.enabled.value);

function handleOnClick(): void {
  trackToggleProps.toggle?.();
}
</script>
