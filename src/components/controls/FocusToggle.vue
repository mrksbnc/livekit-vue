<script setup lang="ts">
import FocusToggleIcon from '@/components/icons/FocusToggleIcon.vue';
import UnfocusToggleIcon from '@/components/icons/UnfocusToggleIcon.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useFocusToggle } from '@/composables/useFocusToggle';
import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';

export type FocusToggleComponentProps = LkStyleProps & {
  /** The track to focus. Defaults to the track reference from the context. */
  trackRef?: TrackReferenceOrPlaceholder;
};

const props = defineProps<FocusToggleComponentProps>();

defineSlots<{ default?: (props: { inFocus: boolean }) => unknown }>();

const { inFocus, attributes, onClick } = useFocusToggle({ trackRef: props.trackRef });
const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-button--icon', 'lk-focus-toggle']);
</script>

<template>
  <button
    type="button"
    v-bind="{ ...styleAttrs, ...attributes }"
    :aria-pressed="inFocus"
    :aria-label="inFocus ? 'Leave focus' : 'Focus'"
    @click="onClick"
  >
    <slot :in-focus="inFocus">
      <UnfocusToggleIcon v-if="inFocus" />
      <FocusToggleIcon v-else />
    </slot>
  </button>
</template>
