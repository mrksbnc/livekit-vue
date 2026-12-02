<template>
	<div
		v-if="choices === undefined"
		class="demo-centered"
	>
		<PreJoin
			:defaults="{ username: 'Ada' }"
			@submit="onSubmit"
			@error="onError"
		/>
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
		<VideoConference />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import type { LocalUserChoices } from '@livekit/components-core';
	import type { AudioCaptureOptions, VideoCaptureOptions } from 'livekit-client';
	import { computed, shallowRef } from 'vue';

	import { LiveKitRoom, PreJoin, VideoConference } from '@/index';

	import { useDemoRoomEvents } from '../room-events';
	import type { DemoEmits, DemoProps } from '../types';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const room = useDemoRoomEvents(emits);

	const choices = shallowRef<LocalUserChoices | undefined>();
	const error = shallowRef<Error | undefined>();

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
