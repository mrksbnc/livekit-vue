<template>
	<LiveKitRoom
		class="demo-room"
		:server-url="serverUrl"
		:token="token"
		:audio="true"
		@connected="onConnected"
		@disconnected="onDisconnected"
		@error="onError"
	>
		<AudioConference />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { AudioConference, LiveKitRoom } from '@mrksbnc/livekit-vue';

	import { useDemoRoomEvents } from '../room-events';
	import type { DemoEmits, DemoProps } from '../types';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const { onConnected, onDisconnected, onError } = useDemoRoomEvents(emits);
</script>
