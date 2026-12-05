<template>
	<div
		v-if="choices === undefined"
		class="demo-centered"
	>
		<PreJoin
			:defaults="{ username: 'Ada' }"
			:participant-count="participantCount"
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
		:encryption="encryption"
		:options="ROOM_OPTIONS"
		:audio="audio"
		:video="video"
		:audio-output="audioOutput"
		:video-quality="videoQuality"
		@connected="room.onConnected"
		@disconnected="room.onDisconnected"
		@error="room.onError"
		@encryption-error="room.onEncryptionError"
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
	import type {
		AudioCaptureOptions,
		AudioOutputOptions,
		VideoCaptureOptions,
	} from 'livekit-client';
	import { computed, ref, shallowRef } from 'vue';

	import {
		LiveKitRoom,
		PreJoin,
		VideoConference,
		type PreJoinChoices,
		type VideoQualityChoices,
	} from '@mrksbnc/livekit-vue';
	import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

	import { BACKGROUND_IMAGES } from '../backgrounds.ts';
	import { useRoomParticipantCount } from '../participant-count.ts';
	import { useDemoRoomEvents } from '../room-events.ts';
	import { ROOM_OPTIONS } from '../room-options.ts';
	import type { DemoEmits, DemoProps } from '../types.ts';

	defineProps<DemoProps>();

	const emits = defineEmits<DemoEmits>();

	const room = useDemoRoomEvents(emits);

	const choices = shallowRef<PreJoinChoices | undefined>();
	const error = shallowRef<Error | undefined>();
	const effect = ref<BackgroundEffect>({ mode: 'none' });
	const participantCount = useRoomParticipantCount();

	const audio = computed<AudioCaptureOptions | false>(() => {
		const current = choices.value;

		return current?.audioEnabled === true ? { deviceId: current.audioDeviceId } : false;
	});

	const video = computed<VideoCaptureOptions | false>(() => {
		const current = choices.value;

		return current?.videoEnabled === true ? { deviceId: current.videoDeviceId } : false;
	});

	const audioOutput = computed<AudioOutputOptions | false>(() => {
		const current = choices.value;

		return current?.audioOutputEnabled === false
			? false
			: { deviceId: current?.audioOutputDeviceId };
	});

	const videoQuality = computed<VideoQualityChoices>(() => ({
		receive: choices.value?.receiveQuality,
		send: choices.value?.sendResolution,
	}));

	function onSubmit(values: PreJoinChoices): void {
		choices.value = values;
	}

	function onError(value: Error): void {
		error.value = value;
	}
</script>
