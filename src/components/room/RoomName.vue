<script setup lang="ts">
	import type { Room } from 'livekit-client';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useRoomInfo } from '@/composables/useRoomInfo';

	export type RoomNameProps = LkStyleProps & {
		/** The room to name. Defaults to the room from the context. */
		room?: Room;
		/** Where the default slot renders, relative to the name. */
		childrenPosition?: 'before' | 'after';
	};

	const props = withDefaults(defineProps<RoomNameProps>(), { childrenPosition: 'before' });

	defineSlots<{ default?: () => unknown }>();

	const { info } = useRoomInfo({ room: props.room });
	const styleAttrs = useStyleAttrs(props, () => ['lk-room-name']);
</script>

<template>
	<span v-bind="styleAttrs">
		<slot v-if="childrenPosition === 'before'" />{{ info.name
		}}<slot v-if="childrenPosition === 'after'" />
	</span>
</template>
