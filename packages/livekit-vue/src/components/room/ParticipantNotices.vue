<template>
	<ul
		v-bind="styleAttrs"
		aria-live="polite"
	>
		<li
			v-for="notice in notices"
			:key="notice.id"
			:class="unstyled ? undefined : 'lk-participant-notice'"
			:data-lk-notice-kind="notice.kind"
		>
			<slot
				name="notice"
				:notice="notice"
				:dismiss="() => dismiss(notice.id)"
			>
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
					<path
						v-if="notice.kind === PARTICIPANT_NOTICE_KIND.JOINED"
						d="M13 5v4M11 7h4"
					/>
					<path
						v-else
						d="M11 7h4"
					/>
				</svg>
				<span>
					{{ textAround(notice)[0]
					}}<span class="lk-participant-notice-name">{{ notice.name }}</span
					>{{ textAround(notice)[1] }}
				</span>
			</slot>
		</li>
	</ul>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import {
		PARTICIPANT_NOTICE_KIND,
		useParticipantNotices,
		type ParticipantNotice,
	} from '#/composables/useParticipantNotices.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface ParticipantNoticesProps extends LkStyleProps {
		room?: Room;
		/** How long a notice stays, in milliseconds. `0` keeps it until it is dismissed. */
		duration?: number;
		/** The most notices at a time. */
		max?: number;
		/** The text after the name of someone who joined. */
		joinedLabel?: string;
		/** The text after the name of someone who left. */
		leftLabel?: string;
	}

	export interface ParticipantNoticeSlotProps {
		notice: ParticipantNotice;
		dismiss: () => void;
	}

	const props = withDefaults(defineProps<ParticipantNoticesProps>(), {
		room: undefined,
		duration: undefined,
		max: undefined,
		joinedLabel: undefined,
		leftLabel: undefined,
	});

	const emits = defineEmits<{
		notice: [notice: ParticipantNotice];
	}>();

	defineSlots<{
		notice?: (props: ParticipantNoticeSlotProps) => unknown;
	}>();

	const { notices, dismiss } = useParticipantNotices({
		room: props.room,
		get duration() {
			return props.duration;
		},
		get max() {
			return props.max;
		},
		onNotice: (notice) => {
			emits('notice', notice);
		},
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-notices']);
	const { parts } = useMessages();

	/** The text before and after the name, which has an element of its own. */
	function textAround(notice: ParticipantNotice): [before: string, after: string] {
		const isJoined = notice.kind === PARTICIPANT_NOTICE_KIND.JOINED;
		const label = isJoined ? props.joinedLabel : props.leftLabel;

		if (label !== undefined) {
			return ['', ` ${label}`];
		}

		return parts(isJoined ? 'participant.joined' : 'participant.left', 'name');
	}
</script>
