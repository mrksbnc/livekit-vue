<template>
	<aside
		ref="aside"
		v-bind="styleAttrs"
		:data-lk-orientation="carouselOrientation"
		:style="{ '--vlk-max-visible-tiles': maxVisibleTiles }"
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

<script setup lang="ts">
	import { getScrollBarWidth, type TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { useElementSize } from '@vueuse/core';
	import { computed, ref, useTemplateRef, watch } from 'vue';

	import ParticipantTile from '#/components/participant/ParticipantTile.vue';
	import TrackLoop from '#/components/room/TrackLoop.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useVisualStableUpdate } from '#/composables/useVisualStableUpdate.ts';
	import { useProvideFeatureContext } from '#/context/feature.context.ts';

	export interface CarouselLayoutProps extends LkStyleProps {
		tracks: TrackReferenceOrPlaceholder[];
		orientation?: 'vertical' | 'horizontal';
		/** Orders the tracks. Default: `sortTrackReferences` of `@livekit/components-core`. */
		customSortFunction?: (tracks: TrackReferenceOrPlaceholder[]) => TrackReferenceOrPlaceholder[];
		manageSubscription?: boolean;
	}

	const props = withDefaults(defineProps<CarouselLayoutProps>(), {
		orientation: undefined,
		customSortFunction: undefined,
		manageSubscription: false,
	});

	defineSlots<{
		default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown;
	}>();

	const MIN_HEIGHT = 130;
	const MIN_WIDTH = 140;
	const MIN_VISIBLE_TILES = 1;
	const ASPECT_RATIO = 16 / 10;
	const ASPECT_RATIO_INVERT = (1 - ASPECT_RATIO) * -1;

	const aside = useTemplateRef<HTMLElement>('aside');
	const { width, height } = useElementSize(aside);
	const features = useProvideFeatureContext({ autoSubscription: props.manageSubscription });
	const styleAttrs = useStyleAttrs(props, () => ['lk-carousel']);

	const previousTiles = ref<number>(0);

	const carouselOrientation = computed<'vertical' | 'horizontal'>(() => {
		return props.orientation ?? (height.value >= width.value ? 'vertical' : 'horizontal');
	});

	const tilesThatFit = computed<number>(() => {
		const scrollBarWidth = getScrollBarWidth();

		if (carouselOrientation.value === 'vertical') {
			const tileSpan = Math.max(width.value * ASPECT_RATIO_INVERT, MIN_HEIGHT);

			return Math.max((height.value - scrollBarWidth) / tileSpan, MIN_VISIBLE_TILES);
		}

		const tileSpan = Math.max(height.value * ASPECT_RATIO, MIN_WIDTH);

		return Math.max((width.value - scrollBarWidth) / tileSpan, MIN_VISIBLE_TILES);
	});

	const maxVisibleTiles = computed<number>(() => {
		return Math.abs(tilesThatFit.value - previousTiles.value) < 0.5
			? Math.round(previousTiles.value)
			: Math.round(tilesThatFit.value);
	});

	const { updatedTrackReferences } = useVisualStableUpdate({
		trackReferences: computed<TrackReferenceOrPlaceholder[]>(() => {
			return props.tracks;
		}),
		get maxItemsOnPage() {
			return maxVisibleTiles.value;
		},
		get customSortFunction() {
			return props.customSortFunction;
		},
	});

	watch(tilesThatFit, (tiles) => {
		if (Math.abs(tiles - previousTiles.value) >= 0.5) {
			previousTiles.value = tiles;
		}
	});

	watch(
		() => props.manageSubscription,
		(autoSubscription) => {
			features.value = { autoSubscription };
		},
	);
</script>
