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
		<VideoConference>
			<template #camera-menu="{ track }">
				<BackgroundEffectSelect
					v-model:effect="effect"
					:track="track"
					:images="BACKGROUND_IMAGES"
				/>
			</template>
			<template #settings>
				<div class="lk-device-menu-heading">Incoming video</div>
				<VideoQualitySelect />
				<div class="lk-device-menu-heading">Camera resolution</div>
				<VideoQualitySelect kind="send" />
			</template>
		</VideoConference>
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { ref } from 'vue';

	import { LiveKitRoom, VideoConference, VideoQualitySelect } from '@mrksbnc/livekit-vue';
	import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

	import { BACKGROUND_IMAGES } from '../backgrounds';
	import { useDemoRoomEvents } from '../room-events';
	import type { DemoEmits, DemoProps } from '../types';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const effect = ref<BackgroundEffect>({ mode: 'none' });

	const { onConnected, onDisconnected, onError, onEncryptionError } = useDemoRoomEvents(emits);
</script>
