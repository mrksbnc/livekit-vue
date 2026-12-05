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
		<VideoConference raised-hand-sound>
			<template #camera-menu="{ track }">
				<BackgroundEffectSelect
					v-model:effect="effect"
					:track="track"
					:images="BACKGROUND_IMAGES"
				/>
			</template>
		</VideoConference>
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { ref } from 'vue';

	import { LiveKitRoom, VideoConference } from '@mrksbnc/livekit-vue';
	import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

	import { BACKGROUND_IMAGES } from '../backgrounds.ts';
	import { useDemoRoomEvents } from '../room-events.ts';
	import { ROOM_OPTIONS } from '../room-options.ts';
	import type { DemoEmits, DemoProps } from '../types.ts';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const effect = ref<BackgroundEffect>({ mode: 'none' });

	const { onConnected, onDisconnected, onError, onEncryptionError } = useDemoRoomEvents(emits);
</script>
