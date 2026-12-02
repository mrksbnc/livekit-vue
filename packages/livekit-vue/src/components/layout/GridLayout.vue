<template>
	<div
		ref="grid"
		v-bind="styleAttrs"
		:data-lk-pagination="totalPageCount > 1"
	>
		<TrackLoop :tracks="tracks">
			<template #default="{ trackRef }">
				<slot :track-ref="trackRef">
					<ParticipantTile />
				</slot>
			</template>
		</TrackLoop>
		<template v-if="props.tracks.length > layout.maxTiles">
			<PaginationIndicator
				:total-page-count="totalPageCount"
				:current-page="currentPage"
			/>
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

<script setup lang="ts">
	import type { GridLayoutDefinition, TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { useTemplateRef, watch } from 'vue';

	import PaginationControl from '@/components/controls/PaginationControl.vue';
	import PaginationIndicator from '@/components/controls/PaginationIndicator.vue';
	import ParticipantTile from '@/components/participant/ParticipantTile.vue';
	import TrackLoop from '@/components/room/TrackLoop.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useGridLayout } from '@/composables/useGridLayout';
	import { usePagination } from '@/composables/usePagination';
	import { useSwipe } from '@/composables/useSwipe';
	import { useProvideFeatureContext } from '@/context/feature.context';

	export interface GridLayoutProps extends LkStyleProps {
		tracks: TrackReferenceOrPlaceholder[];
		layouts?: GridLayoutDefinition[];
		manageSubscription?: boolean;
	}

	const props = withDefaults(defineProps<GridLayoutProps>(), {
		layouts: undefined,
		manageSubscription: false,
	});

	defineSlots<{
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
	const styleAttrs = useStyleAttrs(props, () => ['lk-grid-layout']);

	watch(
		() => props.manageSubscription,
		(autoSubscription) => {
			features.value = { autoSubscription };
		},
	);
</script>
