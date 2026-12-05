<template>
	<button
		type="button"
		v-bind="styleAttrs"
		:data-lk-raised="isRaised"
		:disabled="!canRaise"
		:aria-busy="isPending"
		:aria-label="slots.default === undefined ? label : undefined"
		:title="slots.default === undefined ? label : undefined"
		@click="toggle"
	>
		<template v-if="showIcon">
			<RaisedHandIcon v-if="isRaised" />
			<HandIcon v-else />
		</template>
		<slot :is-raised="isRaised" />
	</button>
</template>

<script setup lang="ts">
	import { computed } from 'vue';

	import HandIcon from '#/components/icons/HandIcon.vue';
	import RaisedHandIcon from '#/components/icons/RaisedHandIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import {
		DEFAULT_LOWER_HAND_AFTER_SPEAKING,
		useRaiseHandToggle,
	} from '#/composables/useRaiseHandToggle.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface RaiseHandToggleProps extends LkStyleProps {
		/** Lowers the hand after you speak for this long, in milliseconds. `0` keeps it up. */
		lowerAfterSpeaking?: number;
		showIcon?: boolean;
		/** The name of the button while the hand is lowered and the slot is empty. */
		raiseLabel?: string;
		/** The name of the button while the hand is up and the slot is empty. */
		lowerLabel?: string;
	}

	const props = withDefaults(defineProps<RaiseHandToggleProps>(), {
		lowerAfterSpeaking: DEFAULT_LOWER_HAND_AFTER_SPEAKING,
		showIcon: true,
		raiseLabel: undefined,
		lowerLabel: undefined,
	});

	const emits = defineEmits<{
		/** The server did not accept the change, or did not answer. */
		error: [error: unknown];
	}>();

	const slots = defineSlots<{ default?: (props: { isRaised: boolean }) => unknown }>();

	const { isRaised, isPending, canRaise, toggle } = useRaiseHandToggle({
		get lowerAfterSpeaking() {
			return props.lowerAfterSpeaking;
		},
		onError: (error) => emits('error', error),
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-raise-hand-toggle']);
	const { t } = useMessages();

	const label = computed<string>(() => {
		return isRaised.value
			? (props.lowerLabel ?? t('control.lowerHand'))
			: (props.raiseLabel ?? t('control.raiseHand'));
	});
</script>
