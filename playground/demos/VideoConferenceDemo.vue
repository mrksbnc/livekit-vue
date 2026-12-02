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
		<VideoConference>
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

	import { BackgroundEffectSelect, type BackgroundEffect } from '@/background';
	import { LiveKitRoom, VideoConference } from '@/index';

	import { BACKGROUND_IMAGES } from '../backgrounds';
	import { useDemoRoomEvents } from '../room-events';
	import type { DemoEmits, DemoProps } from '../types';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const effect = ref<BackgroundEffect>({ mode: 'none' });

	const { onConnected, onDisconnected, onError } = useDemoRoomEvents(emits);
</script>
