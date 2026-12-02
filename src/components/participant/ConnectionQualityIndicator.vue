<script setup lang="ts">
	import type { ConnectionQuality, Participant } from 'livekit-client';

	import { getConnectionQualityIcon } from '@/components/icons/utils';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useConnectionQualityIndicator } from '@/composables/useConnectionQualityIndicator';

	export type ConnectionQualityIndicatorComponentProps = LkStyleProps & {
		/** The participant whose quality to show. Defaults to the participant from the context. */
		participant?: Participant;
	};

	const props = defineProps<ConnectionQualityIndicatorComponentProps>();

	defineSlots<{ default?: (props: { quality: ConnectionQuality }) => unknown }>();

	const { quality } = useConnectionQualityIndicator({ participant: props.participant });
	const styleAttrs = useStyleAttrs(props, () => ['lk-connection-quality']);
</script>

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
