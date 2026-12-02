<script setup lang="ts">
import { getSourceIcon } from '@/components/icons/utils';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useTrackMutedIndicator } from '@/composables/useTrackMutedIndicator';
import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { computed } from 'vue';

export type TrackMutedIndicatorProps = LkStyleProps & {
  /** The track whose muted state to show. */
  trackRef: TrackReferenceOrPlaceholder;
  /** When to render: always, only while muted, or only while unmuted. */
  show?: 'always' | 'muted' | 'unmuted';
};

const props = withDefaults(defineProps<TrackMutedIndicatorProps>(), { show: 'always' });

defineSlots<{ default?: (props: { isMuted: boolean }) => unknown }>();

const { isMuted } = useTrackMutedIndicator({ trackRef: props.trackRef });

const visible = computed<boolean>(
  () =>
    props.show === 'always' ||
    (props.show === 'muted' && isMuted.value) ||
    (props.show === 'unmuted' && !isMuted.value),
);
const styleAttrs = useStyleAttrs(props, () => ['lk-track-muted-indicator']);
</script>

<template>
  <div
    v-if="visible"
    v-bind="styleAttrs"
    :data-lk-muted="isMuted"
    :data-lk-source="trackRef.source"
  >
    <slot :is-muted="isMuted">
      <component :is="getSourceIcon(trackRef.source, !isMuted)" />
    </slot>
  </div>
</template>
