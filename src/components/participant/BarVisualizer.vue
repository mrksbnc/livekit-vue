<script setup lang="ts">
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useBarAnimator } from '@/composables/useBarAnimator';
import { useMultibandTrackVolume } from '@/composables/useTrackVolume';
import { useMaybeTrackRefContext } from '@/context/track_reference.context';
import type { AgentState } from '@/types/agent.types';
import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { LocalAudioTrack, RemoteAudioTrack } from 'livekit-client';
import { computed } from 'vue';

export type BarVisualizerOptions = {
  /** The tallest a bar grows, in percent of the visualizer height. Defaults to 100. */
  maxHeight?: number;
  /** The shortest a bar shrinks, in percent of the visualizer height. Defaults to 20. */
  minHeight?: number;
};

export type BarVisualizerProps = LkStyleProps & {
  /** The agent state, which picks the highlight animation. */
  state?: AgentState;
  /** The number of bars. Read once, when the component mounts. */
  barCount?: number;
  /** The track to visualize. Defaults to the track reference from the context. */
  trackRef?: TrackReferenceOrPlaceholder;
  /** An audio track to visualize, in place of a track reference. */
  track?: LocalAudioTrack | RemoteAudioTrack;
  options?: BarVisualizerOptions;
};

export type BarVisualizerBarAttrs = {
  class: string[];
  style: { height: string };
  'data-lk-highlighted': boolean;
  'data-lk-bar-index': number;
};

const props = withDefaults(defineProps<BarVisualizerProps>(), {
  state: undefined,
  barCount: 15,
  trackRef: undefined,
  track: undefined,
  options: undefined,
});

defineSlots<{
  /** Renders one bar. Bind `attrs` to the element to keep the height and the state. */
  default?: (props: {
    index: number;
    volume: number;
    highlighted: boolean;
    attrs: BarVisualizerBarAttrs;
  }) => unknown;
}>();

const contextTrackRef = useMaybeTrackRefContext();
const target = computed(() => props.trackRef ?? props.track ?? contextTrackRef?.value);

const { frequencyBands } = useMultibandTrackVolume({
  trackOrTrackReference: target,
  options: { bands: props.barCount, loPass: 100, hiPass: 200 },
});

function sequencerInterval(state: AgentState | undefined, barCount: number): number {
  switch (state) {
    case 'connecting':
      return 2000 / barCount;
    case 'initializing':
      return 2000;
    case 'listening':
      return 500;
    case 'thinking':
      return 150;
    default:
      return 1000;
  }
}

const { highlightedIndices } = useBarAnimator({
  state: () => props.state,
  columns: () => props.barCount,
  interval: () => sequencerInterval(props.state, props.barCount),
});

const bars = computed<{ volume: number; attrs: BarVisualizerBarAttrs }[]>(() => {
  const minHeight = props.options?.minHeight ?? 20;
  const maxHeight = props.options?.maxHeight ?? 100;
  return frequencyBands.value.map((volume, index) => {
    const highlighted = highlightedIndices.value.includes(index);
    return {
      volume,
      attrs: {
        class: highlighted ? ['lk-audio-bar', 'lk-highlighted'] : ['lk-audio-bar'],
        style: { height: `${Math.min(maxHeight, Math.max(minHeight, volume * 100 + 5))}%` },
        'data-lk-highlighted': highlighted,
        'data-lk-bar-index': index,
      },
    };
  });
});

const styleAttrs = useStyleAttrs(props, () => ['lk-audio-bar-visualizer']);
</script>

<template>
  <div v-bind="styleAttrs" :data-lk-va-state="state">
    <template v-for="(bar, index) in bars" :key="index">
      <slot
        :index="index"
        :volume="bar.volume"
        :highlighted="bar.attrs['data-lk-highlighted']"
        :attrs="bar.attrs"
      >
        <span v-bind="bar.attrs" />
      </slot>
    </template>
  </div>
</template>
