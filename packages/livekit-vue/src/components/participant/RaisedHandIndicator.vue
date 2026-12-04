<template>
	<div
		v-if="isRaised"
		v-bind="styleAttrs"
		role="img"
		:aria-label="label"
		:title="label"
	>
		<slot>
			<RaisedHandIcon />
		</slot>
	</div>
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';

	import RaisedHandIcon from '@/components/icons/RaisedHandIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useRaisedHand } from '@/composables/useRaisedHand';

	export interface RaisedHandIndicatorProps extends LkStyleProps {
		/** The participant to watch. Default: the one of the participant context. */
		participant?: Participant;
		/** The name of the indicator. */
		label?: string;
	}

	const props = withDefaults(defineProps<RaisedHandIndicatorProps>(), {
		participant: undefined,
		label: 'Raised hand',
	});

	defineSlots<{ default?: () => unknown }>();

	const { isRaised } = useRaisedHand({
		get participant() {
			return props.participant;
		},
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-raised-hand-indicator']);
</script>
