<script setup lang="ts">
import ParticipantTile from '@/components/participant/ParticipantTile.vue';
import TrackLoop from '@/components/room/TrackLoop.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useVisualStableUpdate } from '@/composables/useVisualStableUpdate';
import { useProvideFeatureContext } from '@/context/feature.context';
import { getScrollBarWidth, type TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { useElementSize } from '@vueuse/core';
import { computed, ref, useTemplateRef, watch } from 'vue';

export type CarouselLayoutProps = LkStyleProps & {
  /** The tracks to show, such as `trackReferences` from `useTracks`. */
  tracks: TrackReferenceOrPlaceholder[];
  /** The scroll direction. Defaults to the longer side of the element. */
  orientation?: 'vertical' | 'horizontal';
  /** Tiles subscribe to a remote video only while it is on screen. */
  manageSubscription?: boolean;
};

const props = withDefaults(defineProps<CarouselLayoutProps>(), {
  orientation: undefined,
  manageSubscription: false,
});

defineSlots<{
  /** Renders one tile. Defaults to a `ParticipantTile`. */
  default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown;
}>();

const MIN_HEIGHT = 130;
const MIN_WIDTH = 140;
const MIN_VISIBLE_TILES = 1;
const ASPECT_RATIO = 16 / 10;
const ASPECT_RATIO_INVERT = (1 - ASPECT_RATIO) * -1;

const aside = useTemplateRef<HTMLElement>('aside');
const { width, height } = useElementSize(aside);

const carouselOrientation = computed<'vertical' | 'horizontal'>(
  () => props.orientation ?? (height.value >= width.value ? 'vertical' : 'horizontal'),
);

const tilesThatFit = computed<number>(() => {
  const scrollBarWidth = getScrollBarWidth();
  if (carouselOrientation.value === 'vertical') {
    const tileSpan = Math.max(width.value * ASPECT_RATIO_INVERT, MIN_HEIGHT);
    return Math.max((height.value - scrollBarWidth) / tileSpan, MIN_VISIBLE_TILES);
  }
  const tileSpan = Math.max(height.value * ASPECT_RATIO, MIN_WIDTH);
  return Math.max((width.value - scrollBarWidth) / tileSpan, MIN_VISIBLE_TILES);
});

// Hold the tile count until it changes by half a tile, so a resize does not reshuffle the tiles.
const previousTiles = ref<number>(0);
const maxVisibleTiles = computed<number>(() =>
  Math.abs(tilesThatFit.value - previousTiles.value) < 0.5
    ? Math.round(previousTiles.value)
    : Math.round(tilesThatFit.value),
);
watch(tilesThatFit, (tiles) => {
  if (Math.abs(tiles - previousTiles.value) >= 0.5) {
    previousTiles.value = tiles;
  }
});

const { updatedTrackReferences } = useVisualStableUpdate({
  trackReferences: computed(() => props.tracks),
  get maxItemsOnPage() {
    return maxVisibleTiles.value;
  },
});

const features = useProvideFeatureContext({ autoSubscription: props.manageSubscription });
watch(
  () => props.manageSubscription,
  (autoSubscription) => {
    features.value = { autoSubscription };
  },
);

const styleAttrs = useStyleAttrs(props, () => ['lk-carousel']);
</script>

<template>
  <aside
    ref="aside"
    v-bind="styleAttrs"
    :data-lk-orientation="carouselOrientation"
    :style="{ '--lk-max-visible-tiles': maxVisibleTiles }"
  >
    <TrackLoop :tracks="updatedTrackReferences">
      <template #default="{ trackRef }">
        <slot :track-ref="trackRef">
          <ParticipantTile />
        </slot>
      </template>
    </TrackLoop>
  </aside>
</template>
