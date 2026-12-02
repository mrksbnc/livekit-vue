<script setup lang="ts">
import PaginationControl from '@/components/controls/PaginationControl.vue';
import PaginationIndicator from '@/components/controls/PaginationIndicator.vue';
import ParticipantTile from '@/components/participant/ParticipantTile.vue';
import TrackLoop from '@/components/room/TrackLoop.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useGridLayout } from '@/composables/useGridLayout';
import { usePagination } from '@/composables/usePagination';
import { useSwipe } from '@/composables/useSwipe';
import { useProvideFeatureContext } from '@/context/feature.context';
import type { GridLayoutDefinition, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { useTemplateRef, watch } from 'vue';

export type GridLayoutProps = LkStyleProps & {
  /** The tracks to show, such as `trackReferences` from `useTracks`. */
  tracks: TrackReferenceOrPlaceholder[];
  /** The grid shapes to choose from. Defaults to the upstream layouts. */
  layouts?: GridLayoutDefinition[];
  /** Tiles subscribe to a remote video only while it is on screen. */
  manageSubscription?: boolean;
};

const props = withDefaults(defineProps<GridLayoutProps>(), {
  layouts: undefined,
  manageSubscription: false,
});

defineSlots<{
  /** Renders one tile. Defaults to a `ParticipantTile`. */
  default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown;
}>();

const grid = useTemplateRef<HTMLDivElement>('grid');

const { layout } = useGridLayout({
  gridElement: grid,
  trackCount: () => props.tracks.length,
  get layouts() {
    return props.layouts;
  },
});
const { tracks, totalPageCount, currentPage, nextPage, prevPage } = usePagination(
  () => layout.value.maxTiles,
  () => props.tracks,
);

useSwipe({ element: grid, options: { onLeftSwipe: nextPage, onRightSwipe: prevPage } });

const features = useProvideFeatureContext({ autoSubscription: props.manageSubscription });
watch(
  () => props.manageSubscription,
  (autoSubscription) => {
    features.value = { autoSubscription };
  },
);

const styleAttrs = useStyleAttrs(props, () => ['lk-grid-layout']);
</script>

<template>
  <div ref="grid" v-bind="styleAttrs" :data-lk-pagination="totalPageCount > 1">
    <TrackLoop :tracks="tracks">
      <template #default="{ trackRef }">
        <slot :track-ref="trackRef">
          <ParticipantTile />
        </slot>
      </template>
    </TrackLoop>
    <template v-if="props.tracks.length > layout.maxTiles">
      <PaginationIndicator :total-page-count="totalPageCount" :current-page="currentPage" />
      <PaginationControl
        :total-page-count="totalPageCount"
        :current-page="currentPage"
        :pages-container="grid"
        @next="nextPage"
        @prev="prevPage"
      />
    </template>
  </div>
</template>
