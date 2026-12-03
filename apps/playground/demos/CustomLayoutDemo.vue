<template>
	<LiveKitRoom
		class="demo-room"
		:server-url="serverUrl"
		:token="token"
		:encryption="encryption"
		:audio="true"
		:video="true"
		@connected="onConnected"
		@disconnected="onDisconnected"
		@error="onError"
		@encryption-error="onEncryptionError"
	>
		<CustomStage />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { LiveKitRoom } from '@mrksbnc/livekit-vue';

	import { useDemoRoomEvents } from '../room-events';
	import type { DemoEmits, DemoProps } from '../types';
	import CustomStage from './CustomStage.vue';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const { onConnected, onDisconnected, onError, onEncryptionError } = useDemoRoomEvents(emits);
</script>
