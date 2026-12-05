<template>
	<div
		v-bind="styleAttrs"
		:data-lk-quality="quality"
		:title="t('connection.quality', { quality: t(QUALITY_KEYS[quality]) })"
	>
		<slot :quality="quality">
			<component :is="getConnectionQualityIcon(quality)" />
		</slot>
	</div>
</template>

<script setup lang="ts">
	import { ConnectionQuality, type Participant } from 'livekit-client';

	import { getConnectionQualityIcon } from '#/components/icons/utils.ts';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useConnectionQualityIndicator } from '#/composables/useConnectionQualityIndicator.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import type { LkMessageKey } from '#/i18n/messages.ts';

	export interface ConnectionQualityIndicatorComponentProps extends LkStyleProps {
		participant?: Participant;
	}

	const QUALITY_KEYS = {
		[ConnectionQuality.Excellent]: 'connection.quality.excellent',
		[ConnectionQuality.Good]: 'connection.quality.good',
		[ConnectionQuality.Poor]: 'connection.quality.poor',
		[ConnectionQuality.Lost]: 'connection.quality.lost',
		[ConnectionQuality.Unknown]: 'connection.quality.unknown',
	} as const satisfies Record<ConnectionQuality, LkMessageKey>;

	const props = defineProps<ConnectionQualityIndicatorComponentProps>();

	defineSlots<{ default?: (props: { quality: ConnectionQuality }) => unknown }>();

	const { quality } = useConnectionQualityIndicator({
		get participant() {
			return props.participant;
		},
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-connection-quality']);
	const { t } = useMessages();
</script>
