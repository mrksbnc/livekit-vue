<template>
	<span
		v-bind="styleAttrs"
		:title="text"
	>
		<slot :count="count">
			<ParticipantsIcon v-if="!unstyled" />
			<span aria-hidden="true">{{ count }}</span>
			<span class="lk-sr-only">{{ text }}</span>
		</slot>
	</span>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';
	import { computed } from 'vue';

	import ParticipantsIcon from '#/components/icons/ParticipantsIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useParticipants } from '#/composables/useParticipants.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import { isSingular } from '#/i18n/messages.ts';

	export interface ParticipantCountProps extends LkStyleProps {
		room?: Room;
		/** The word after a count of one. Default: the text of `participants.one`. */
		singularLabel?: string;
		/** The word after any other count. Default: the text of `participants.other`. */
		pluralLabel?: string;
	}

	export interface ParticipantCountSlotProps {
		count: number;
	}

	const props = withDefaults(defineProps<ParticipantCountProps>(), {
		room: undefined,
		singularLabel: undefined,
		pluralLabel: undefined,
	});

	defineSlots<{ default?: (props: ParticipantCountSlotProps) => unknown }>();

	const { participants } = useParticipants({ room: props.room });

	const count = computed<number>(() => participants.value.length);

	const { t, locale } = useMessages();

	const text = computed<string>(() => {
		const isOne = isSingular(count.value, locale.value);
		const label = isOne ? props.singularLabel : props.pluralLabel;

		if (label !== undefined) {
			return `${count.value} ${label}`;
		}

		return isOne
			? t('participants.one', { count: count.value })
			: t('participants.other', { count: count.value });
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-count']);
</script>
