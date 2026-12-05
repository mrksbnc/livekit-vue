<template>
	<div
		v-bind="styleAttrs"
		:data-lk-connection-state="connectionState"
	>
		<RoomContextProvider
			v-if="room !== undefined"
			:room="room"
		>
			<slot :room="room" />
		</RoomContextProvider>
	</div>
</template>

<script setup lang="ts">
	import type {
		AudioCaptureOptions,
		AudioOutputOptions,
		DisconnectReason,
		MediaDeviceFailure,
		Room,
		RoomConnectOptions,
		RoomOptions,
		ScreenShareCaptureOptions,
		VideoCaptureOptions,
	} from 'livekit-client';

	import RoomContextProvider from '#/components/context/RoomContextProvider.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useLiveKitRoom } from '#/composables/useLiveKitRoom.ts';
	import type { VideoQualityChoices } from '#/composables/useVideoQuality.ts';
	import type { RoomEncryptionOptions } from '#/types/encryption.types.ts';

	export interface LiveKitRoomComponentProps extends LkStyleProps {
		serverUrl?: string;
		token?: string;
		audio?: AudioCaptureOptions | boolean;
		video?: VideoCaptureOptions | boolean;
		screen?: ScreenShareCaptureOptions | boolean;
		audioOutput?: AudioOutputOptions | boolean;
		/** The video quality to start with, such as the choices of `PreJoin`. */
		videoQuality?: VideoQualityChoices;
		persistUserChoices?: boolean;
		connect?: boolean;
		options?: RoomOptions;
		connectOptions?: RoomConnectOptions;
		encryption?: RoomEncryptionOptions;
		room?: Room;
		simulateParticipants?: number;
	}

	const props = withDefaults(defineProps<LiveKitRoomComponentProps>(), {
		audio: false,
		video: false,
		screen: false,
		audioOutput: undefined,
		videoQuality: undefined,
		persistUserChoices: true,
		connect: true,
	});

	const emits = defineEmits<{
		connected: [];
		disconnected: [reason?: DisconnectReason];
		error: [error: Error];
		mediaDeviceFailure: [failure?: MediaDeviceFailure];
		encryptionError: [error: Error];
	}>();

	defineSlots<{ default?: (props: { room: Room }) => unknown }>();

	const { room, connectionState } = useLiveKitRoom({
		get serverUrl() {
			return props.serverUrl;
		},
		get token() {
			return props.token;
		},
		get audio() {
			return props.audio;
		},
		get video() {
			return props.video;
		},
		get screen() {
			return props.screen;
		},
		get audioOutput() {
			return props.audioOutput;
		},
		get videoQuality() {
			return props.videoQuality;
		},
		get persistUserChoices() {
			return props.persistUserChoices;
		},
		get connect() {
			return props.connect;
		},
		get options() {
			return props.options;
		},
		get connectOptions() {
			return props.connectOptions;
		},
		get encryption() {
			return props.encryption;
		},
		get room() {
			return props.room;
		},
		get simulateParticipants() {
			return props.simulateParticipants;
		},
		onConnected: () => emits('connected'),
		onDisconnected: (reason) => emits('disconnected', reason),
		onError: (error) => emits('error', error),
		onMediaDeviceFailure: (failure) => emits('mediaDeviceFailure', failure),
		onEncryptionError: (error) => emits('encryptionError', error),
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-root', 'lk-room-container']);
</script>
