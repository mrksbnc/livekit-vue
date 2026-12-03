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

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useParticipants } from '@/composables/useParticipants';

	export interface ParticipantCountProps extends LkStyleProps {
		room?: Room;
		/** The word after a count of one, for a screen reader and the tooltip. */
		singularLabel?: string;
		/** The word after any other count. */
		pluralLabel?: string;
	}

	export interface ParticipantCountSlotProps {
		count: number;
	}

	const props = withDefaults(defineProps<ParticipantCountProps>(), {
		room: undefined,
		singularLabel: 'participant',
		pluralLabel: 'participants',
	});

	defineSlots<{ default?: (props: ParticipantCountSlotProps) => unknown }>();

	const { participants } = useParticipants({ room: props.room });

	const count = computed<number>(() => participants.value.length);

	const text = computed<string>(
		() => `${count.value} ${count.value === 1 ? props.singularLabel : props.pluralLabel}`,
	);

	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-count']);
</script>
