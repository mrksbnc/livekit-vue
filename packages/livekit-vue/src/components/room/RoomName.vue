<template>
	<span v-bind="styleAttrs">
		<slot v-if="childrenPosition === 'before'" />{{ info.name
		}}<slot v-if="childrenPosition === 'after'" />
	</span>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useRoomInfo } from '@/composables/useRoomInfo';

	export interface RoomNameProps extends LkStyleProps {
		room?: Room;
		childrenPosition?: 'before' | 'after';
	}

	const props = withDefaults(defineProps<RoomNameProps>(), { childrenPosition: 'before' });

	defineSlots<{ default?: () => unknown }>();

	const { info } = useRoomInfo({ room: props.room });
	const styleAttrs = useStyleAttrs(props, () => ['lk-room-name']);
</script>
