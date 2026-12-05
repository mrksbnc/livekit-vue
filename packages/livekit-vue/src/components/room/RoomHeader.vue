<template>
	<header v-bind="styleAttrs">
		<slot
			name="title"
			:title="displayName"
		>
			<span
				v-if="displayName !== ''"
				:class="unstyled ? undefined : 'lk-room-header-name'"
				>{{ displayName }}</span
			>
		</slot>
		<ParticipantCount
			v-if="participantCount"
			:room="room"
			:unstyled="unstyled"
		/>
		<div
			v-if="raisedHands || callDuration || slots.default !== undefined"
			:class="unstyled ? undefined : 'lk-room-header-end'"
		>
			<RaisedHands
				v-if="raisedHands"
				:room="room"
				:unstyled="unstyled"
			/>
			<CallDuration
				v-if="callDuration"
				:room="room"
				:started-at="callStartedAt"
				:unstyled="unstyled"
			/>
			<slot />
		</div>
	</header>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useRoomInfo } from '#/composables/useRoomInfo.ts';

	import CallDuration from './CallDuration.vue';
	import ParticipantCount from './ParticipantCount.vue';
	import RaisedHands from './RaisedHands.vue';

	export interface RoomHeaderProps extends LkStyleProps {
		room?: Room;
		/** The title to show instead of the name of the room. */
		name?: string;
		/** Shows how many people are in the call. */
		participantCount?: boolean;
		/** Shows who has a raised hand. */
		raisedHands?: boolean;
		/** Shows how long the call lasts. */
		callDuration?: boolean;
		/** When the call started, as a date or in milliseconds. Default: the time you joined. */
		callStartedAt?: Date | number;
	}

	export interface RoomHeaderTitleSlotProps {
		/** The `name` prop, or the name of the room. */
		title: string;
	}

	const props = withDefaults(defineProps<RoomHeaderProps>(), {
		room: undefined,
		name: undefined,
		participantCount: true,
		raisedHands: true,
		callDuration: true,
		callStartedAt: undefined,
	});

	const slots = defineSlots<{
		/** Replaces the name of the room. */
		title?: (props: RoomHeaderTitleSlotProps) => unknown;
		/** Items at the end of the header, such as a button. */
		default?: () => unknown;
	}>();

	const { info } = useRoomInfo({ room: props.room });

	const displayName = computed<string>(() => props.name ?? info.value.name);

	const styleAttrs = useStyleAttrs(props, () => ['lk-room-header']);
</script>
