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

<script setup lang="ts">
	import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { computed } from 'vue';

	import { getSourceIcon } from '#/components/icons/utils.ts';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useTrackMutedIndicator } from '#/composables/useTrackMutedIndicator.ts';

	export interface TrackMutedIndicatorProps extends LkStyleProps {
		trackRef: TrackReferenceOrPlaceholder;
		show?: 'always' | 'muted' | 'unmuted';
	}

	const props = withDefaults(defineProps<TrackMutedIndicatorProps>(), { show: 'always' });

	defineSlots<{ default?: (props: { isMuted: boolean }) => unknown }>();

	const { isMuted } = useTrackMutedIndicator({
		get trackRef() {
			return props.trackRef;
		},
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-track-muted-indicator']);

	const visible = computed<boolean>(() => {
		return (
			props.show === 'always' ||
			(props.show === 'muted' && isMuted.value) ||
			(props.show === 'unmuted' && !isMuted.value)
		);
	});
</script>
