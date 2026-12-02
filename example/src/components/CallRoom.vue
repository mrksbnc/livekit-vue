<template>
	<CallHeader
		:kind="kind"
		:room="room"
	>
		<span
			v-if="startedAt !== undefined"
			class="call-time"
		>
			{{ elapsed }}
		</span>
		<CopyLinkButton />
	</CallHeader>

	<!-- The pre-join page set the devices, so the room ignores the state that the last call saved. -->
	<LiveKitRoom
		class="call-room"
		:server-url="connection.serverUrl"
		:token="connection.token"
		:audio="audio"
		:video="video"
		:persist-user-choices="false"
		@connected="startedAt = Date.now()"
		@disconnected="emits('leave')"
		@error="(cause: Error) => emits('error', cause.message)"
	>
		<VideoConference v-if="kind === 'video'">
			<template #camera-menu="{ track }">
				<BackgroundEffectSelect
					v-model:effect="effect"
					:track="track"
					:images="BACKGROUND_IMAGES"
				/>
			</template>
		</VideoConference>
		<AudioConference v-else />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import type { AudioCaptureOptions, VideoCaptureOptions } from 'livekit-client';
	import { computed, onBeforeUnmount, ref } from 'vue';

	import {
		AudioConference,
		LiveKitRoom,
		VideoConference,
		type LocalUserChoices,
	} from '@mrksbnc/livekit-vue';
	import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

	import type { ConnectionDetails } from '../lib/api';
	import { BACKGROUND_IMAGES } from '../lib/backgrounds';
	import type { CallKind } from '../lib/calls';
	import CallHeader from './CallHeader.vue';
	import CopyLinkButton from './CopyLinkButton.vue';

	const props = defineProps<{
		kind: CallKind;
		room: string;
		connection: ConnectionDetails;
		choices: LocalUserChoices;
	}>();

	const emits = defineEmits<{ leave: []; error: [message: string] }>();

	const effect = defineModel<BackgroundEffect>('effect', { required: true });

	const startedAt = ref<number>();
	const now = ref<number>(Date.now());
	const timer = setInterval(() => (now.value = Date.now()), 1000);

	const audio = computed<AudioCaptureOptions | false>(() => {
		return props.choices.audioEnabled ? { deviceId: props.choices.audioDeviceId } : false;
	});

	const video = computed<VideoCaptureOptions | false>(() => {
		return props.kind === 'video' && props.choices.videoEnabled
			? { deviceId: props.choices.videoDeviceId }
			: false;
	});

	const elapsed = computed<string>(() => {
		const seconds = Math.max(0, Math.floor((now.value - (startedAt.value ?? now.value)) / 1000));
		const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');

		return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
	});

	onBeforeUnmount(() => clearInterval(timer));
</script>

<style scoped>
	.call-room {
		flex: 1;
		min-block-size: 0;
	}

	.call-time {
		font-family: var(--vlk-font-mono);
		font-variant-numeric: tabular-nums;
	}
</style>
