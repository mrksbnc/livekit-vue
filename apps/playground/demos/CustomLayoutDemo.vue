<template>
	<LiveKitRoom
		class="demo-room"
		:server-url="serverUrl"
		:token="token"
		:encryption="encryption"
		:options="ROOM_OPTIONS"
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

	import { useDemoRoomEvents } from '../room-events.ts';
	import { ROOM_OPTIONS } from '../room-options.ts';
	import type { DemoEmits, DemoProps } from '../types.ts';
	import CustomStage from './CustomStage.vue';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const { onConnected, onDisconnected, onError, onEncryptionError } = useDemoRoomEvents(emits);
</script>
