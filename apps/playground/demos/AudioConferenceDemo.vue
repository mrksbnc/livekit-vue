<template>
	<LiveKitRoom
		class="demo-room"
		:server-url="serverUrl"
		:token="token"
		:encryption="encryption"
		:audio="true"
		@connected="onConnected"
		@disconnected="onDisconnected"
		@error="onError"
		@encryption-error="onEncryptionError"
	>
		<AudioConference raised-hand-sound />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { AudioConference, LiveKitRoom } from '@mrksbnc/livekit-vue';

	import { useDemoRoomEvents } from '../room-events.ts';
	import type { DemoEmits, DemoProps } from '../types.ts';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const { onConnected, onDisconnected, onError, onEncryptionError } = useDemoRoomEvents(emits);
</script>
