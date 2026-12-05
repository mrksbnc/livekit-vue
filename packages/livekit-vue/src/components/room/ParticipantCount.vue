<template>
	<span
		v-bind="styleAttrs"
		:title="text"
	>
		<slot :count="count">
			<svg
				v-if="!unstyled"
				class="lk-icon"
				aria-hidden="true"
				focusable="false"
				viewBox="0 0 16 16"
				width="16"
				height="16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<circle
					cx="6"
					cy="5"
					r="2.5"
				/>
				<path d="M1.5 13.5c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" />
				<path d="M10.5 2.75a2.5 2.5 0 0 1 0 4.5M12.5 9.75c1.25.5 2 1.75 2 3.75" />
			</svg>
			<span aria-hidden="true">{{ count }}</span>
			<span class="lk-sr-only">{{ text }}</span>
		</slot>
	</span>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useParticipants } from '#/composables/useParticipants.ts';
	import { useMessages } from '#/context/messages.context.ts';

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
		// The plural rule of the language of the texts. Without a locale, the texts are English.
		const isOne =
			locale.value === undefined
				? count.value === 1
				: new Intl.PluralRules(locale.value).select(count.value) === 'one';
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
