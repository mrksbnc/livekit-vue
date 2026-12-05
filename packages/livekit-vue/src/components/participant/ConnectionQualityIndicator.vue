<template>
	<div
		v-bind="styleAttrs"
		:data-lk-quality="quality"
		:title="`Connection quality: ${quality}`"
	>
		<slot :quality="quality">
			<component :is="getConnectionQualityIcon(quality)" />
		</slot>
	</div>
</template>

<script setup lang="ts">
	import type { ConnectionQuality, Participant } from 'livekit-client';

	import { getConnectionQualityIcon } from '@/components/icons/utils';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useConnectionQualityIndicator } from '@/composables/useConnectionQualityIndicator';

	export interface ConnectionQualityIndicatorComponentProps extends LkStyleProps {
		participant?: Participant;
	}

	const props = defineProps<ConnectionQualityIndicatorComponentProps>();

	defineSlots<{ default?: (props: { quality: ConnectionQuality }) => unknown }>();

	const { quality } = useConnectionQualityIndicator({
		get participant() {
			return props.participant;
		},
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-connection-quality']);
</script>
