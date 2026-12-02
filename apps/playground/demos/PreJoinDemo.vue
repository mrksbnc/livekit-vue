<template>
	<div
		v-if="choices === undefined"
		class="demo-centered"
	>
		<PreJoin
			:defaults="{ username: 'Ada' }"
			@submit="onSubmit"
			@error="onError"
		>
			<template #camera-menu="{ track }">
				<BackgroundEffectSelect
					v-model:effect="effect"
					:track="track"
					:images="BACKGROUND_IMAGES"
				/>
			</template>
		</PreJoin>
		<p
			v-if="error !== undefined"
			class="demo-error"
			role="alert"
		>
			{{ error.message }}
		</p>
	</div>
	<LiveKitRoom
		v-else
		class="demo-room"
		:server-url="serverUrl"
		:token="token"
		:audio="audio"
		:video="video"
		@connected="room.onConnected"
		@disconnected="room.onDisconnected"
		@error="room.onError"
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
	import type { LocalUserChoices } from '@livekit/components-core';
	import type { AudioCaptureOptions, VideoCaptureOptions } from 'livekit-client';
	import { computed, ref, shallowRef } from 'vue';

	import { LiveKitRoom, PreJoin, VideoConference } from '@mrksbnc/livekit-vue';
	import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

	import { BACKGROUND_IMAGES } from '../backgrounds';
	import { useDemoRoomEvents } from '../room-events';
	import type { DemoEmits, DemoProps } from '../types';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const room = useDemoRoomEvents(emits);

	const choices = shallowRef<LocalUserChoices | undefined>();
	const error = shallowRef<Error | undefined>();
	const effect = ref<BackgroundEffect>({ mode: 'none' });

	const audio = computed<AudioCaptureOptions | false>(() => {
		const current = choices.value;

		return current?.audioEnabled === true ? { deviceId: current.audioDeviceId } : false;
	});

	const video = computed<VideoCaptureOptions | false>(() => {
		const current = choices.value;

		return current?.videoEnabled === true ? { deviceId: current.videoDeviceId } : false;
	});

	function onSubmit(values: LocalUserChoices): void {
		choices.value = values;
	}

	function onError(value: Error): void {
		error.value = value;
	}
</script>
