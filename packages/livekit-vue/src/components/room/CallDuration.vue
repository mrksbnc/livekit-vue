<template>
	<span
		v-bind="styleAttrs"
		role="timer"
		:aria-label="label ?? t('callDuration.label')"
		:title="label ?? t('callDuration.label')"
	>
		<slot
			:seconds="seconds"
			:text="text"
			>{{ text }}</slot
		>
	</span>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useCallDuration } from '#/composables/useCallDuration.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface CallDurationProps extends LkStyleProps {
		room?: Room;
		/** When the call started, as a date or in milliseconds. Default: the time you joined. */
		startedAt?: Date | number;
		/** The name of the timer, for a screen reader and the tooltip. */
		label?: string;
	}

	export interface CallDurationSlotProps {
		/** The whole seconds since the call started. */
		seconds: number;
		/** The duration as `HH:MM:SS`. */
		text: string;
	}

	const props = withDefaults(defineProps<CallDurationProps>(), {
		room: undefined,
		startedAt: undefined,
		label: undefined,
	});

	defineSlots<{ default?: (props: CallDurationSlotProps) => unknown }>();

	const { seconds, text } = useCallDuration({
		room: props.room,
		startedAt: () => props.startedAt,
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-call-duration']);
	const { t } = useMessages();
</script>
