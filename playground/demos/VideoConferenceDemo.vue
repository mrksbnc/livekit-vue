<template>
	<LiveKitRoom
		class="demo-room"
		:server-url="serverUrl"
		:token="token"
		:audio="true"
		:video="true"
		@connected="onConnected"
		@disconnected="onDisconnected"
		@error="onError"
	>
		<VideoConference />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { LiveKitRoom, VideoConference } from '@/index';

	import { useDemoRoomEvents } from '../room-events';
	import type { DemoEmits, DemoProps } from '../types';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const { onConnected, onDisconnected, onError } = useDemoRoomEvents(emits);
</script>
