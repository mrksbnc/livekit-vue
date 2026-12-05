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
		<VoiceAssistantStage />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { LiveKitRoom } from '@mrksbnc/livekit-vue';

	import { useDemoRoomEvents } from '../room-events.ts';
	import type { DemoEmits, DemoProps } from '../types.ts';
	import VoiceAssistantStage from './VoiceAssistantStage.vue';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const { onConnected, onDisconnected, onError } = useDemoRoomEvents(emits);
</script>
