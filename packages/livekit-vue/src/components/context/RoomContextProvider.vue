<template>
	<slot />
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';
	import { watch } from 'vue';

	import { useProvideRoomContext } from '#/context/room.context.ts';

	interface RoomContextProviderProps {
		room: Room;
	}

	const props = defineProps<RoomContextProviderProps>();

	defineSlots<{ default?: () => unknown }>();

	const context = useProvideRoomContext(props.room);

	watch(
		() => props.room,
		(room) => {
			context.value = room;
		},
	);
</script>
