<template>
	<div
		v-if="isRaised"
		v-bind="styleAttrs"
		role="img"
		:aria-label="label ?? t('raisedHand.label')"
		:title="label ?? t('raisedHand.label')"
	>
		<slot>
			<RaisedHandIcon />
		</slot>
	</div>
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';

	import RaisedHandIcon from '#/components/icons/RaisedHandIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useRaisedHand } from '#/composables/useRaisedHand.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface RaisedHandIndicatorProps extends LkStyleProps {
		/** The participant to watch. Default: the one of the participant context. */
		participant?: Participant;
		/** The name of the indicator. */
		label?: string;
	}

	const props = withDefaults(defineProps<RaisedHandIndicatorProps>(), {
		participant: undefined,
		label: undefined,
	});

	defineSlots<{ default?: () => unknown }>();

	const { isRaised } = useRaisedHand({
		get participant() {
			return props.participant;
		},
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-raised-hand-indicator']);
	const { t } = useMessages();
</script>
