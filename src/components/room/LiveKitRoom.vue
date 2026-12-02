<script setup lang="ts">
	import type {
		AudioCaptureOptions,
		DisconnectReason,
		MediaDeviceFailure,
		Room,
		RoomConnectOptions,
		RoomOptions,
		ScreenShareCaptureOptions,
		VideoCaptureOptions,
	} from 'livekit-client';

	import RoomContextProvider from '@/components/context/RoomContextProvider.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useLiveKitRoom } from '@/composables/useLiveKitRoom';

	export type LiveKitRoomComponentProps = LkStyleProps & {
		/** The URL of the LiveKit server, such as `wss://<project>.livekit.cloud`. */
		serverUrl?: string;
		/** The access token of the participant. The room connects once both this and `serverUrl` are set. */
		token?: string;
		/** Publishes the microphone once connected. */
		audio?: AudioCaptureOptions | boolean;
		/** Publishes the camera once connected. */
		video?: VideoCaptureOptions | boolean;
		/** Publishes a screen share once connected. */
		screen?: ScreenShareCaptureOptions | boolean;
		/** Connects while true, and disconnects when it turns false. */
		connect?: boolean;
		/** Options for a room this component creates. Without effect when `room` is set. */
		options?: RoomOptions;
		connectOptions?: RoomConnectOptions;
		/** A room to use instead of creating one. */
		room?: Room;
		/** Fills the room with this many simulated participants, for development. */
		simulateParticipants?: number;
	};

	const props = withDefaults(defineProps<LiveKitRoomComponentProps>(), {
		audio: false,
		video: false,
		screen: false,
		connect: true,
	});

	const emit = defineEmits<{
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
		get connect() {
			return props.connect;
		},
		get options() {
			return props.options;
		},
		get connectOptions() {
			return props.connectOptions;
		},
		get room() {
			return props.room;
		},
		get simulateParticipants() {
			return props.simulateParticipants;
		},
		onConnected: () => emit('connected'),
		onDisconnected: (reason) => emit('disconnected', reason),
		onError: (error) => emit('error', error),
		onMediaDeviceFailure: (failure) => emit('mediaDeviceFailure', failure),
		onEncryptionError: (error) => emit('encryptionError', error),
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-root', 'lk-room-container']);
</script>

<template>
	<div
		v-bind="styleAttrs"
		:data-lk-connection-state="connectionState"
	>
		<RoomContextProvider
			v-if="room"
			:room="room"
		>
			<slot :room="room" />
		</RoomContextProvider>
	</div>
</template>
