<template>
	<div v-bind="styleAttrs">
		<div class="lk-video-container">
			<video
				v-if="videoTrack !== undefined"
				ref="video"
				width="1280"
				height="720"
				muted
				playsinline
				:data-lk-facing-mode="facingMode"
			/>
			<div
				v-if="videoTrack === undefined || !videoEnabled"
				class="lk-camera-off-note"
			>
				<slot name="placeholder">
					<ParticipantAvatar :name="username" />
				</slot>
			</div>
		</div>
		<div class="lk-button-group-container">
			<div
				class="lk-button-group"
				data-lk-kind="audio"
			>
				<TrackToggle
					:source="Track.Source.Microphone"
					:initial-state="audioEnabled"
					@change="(enabled: boolean) => (audioEnabled = enabled)"
				>
					{{ micLabel }}
				</TrackToggle>
				<div class="lk-button-group-menu">
					<MediaDeviceMenu
						kind="audioinput"
						aria-label="Choose a microphone"
						:initial-selection="audioDeviceId"
						:disabled="audioTrack === undefined"
						:tracks="{ audioinput: audioTrack }"
						@active-device-change="(_kind, id) => (audioDeviceId = id)"
					>
						<template
							v-if="slots['microphone-menu'] !== undefined"
							#append="{ close }"
						>
							<slot
								name="microphone-menu"
								:track="audioTrack"
								:close="close"
							/>
						</template>
					</MediaDeviceMenu>
				</div>
			</div>
			<div
				class="lk-button-group"
				data-lk-kind="video"
			>
				<TrackToggle
					:source="Track.Source.Camera"
					:initial-state="videoEnabled"
					@change="(enabled: boolean) => (videoEnabled = enabled)"
				>
					{{ camLabel }}
				</TrackToggle>
				<div class="lk-button-group-menu">
					<MediaDeviceMenu
						kind="videoinput"
						aria-label="Choose a camera"
						:initial-selection="videoDeviceId"
						:disabled="videoTrack === undefined"
						:tracks="{ videoinput: videoTrack }"
						@active-device-change="(_kind, id) => (videoDeviceId = id)"
					>
						<template
							v-if="slots['camera-menu'] !== undefined"
							#append="{ close }"
						>
							<slot
								name="camera-menu"
								:track="videoTrack"
								:close="close"
							/>
						</template>
					</MediaDeviceMenu>
				</div>
			</div>
		</div>
		<form
			class="lk-username-container"
			@submit.prevent="handleSubmit"
		>
			<input
				v-model="username"
				class="lk-form-control"
				name="username"
				type="text"
				autocomplete="off"
				:aria-label="userLabel"
				:placeholder="userLabel"
			/>
			<button
				class="lk-button lk-join-button"
				type="submit"
				:disabled="!isValid"
			>
				{{ joinLabel }}
			</button>
		</form>
		<template v-if="debug">
			<strong>User Choices:</strong>
			<ul class="lk-list lk-prejoin-debug">
				<li>Username: {{ userChoices.username }}</li>
				<li>Video Enabled: {{ userChoices.videoEnabled }}</li>
				<li>Audio Enabled: {{ userChoices.audioEnabled }}</li>
				<li>Video Device: {{ userChoices.videoDeviceId }}</li>
				<li>Audio Device: {{ userChoices.audioDeviceId }}</li>
			</ul>
		</template>
	</div>
</template>

<script setup lang="ts">
	import type { LocalUserChoices } from '@livekit/components-core';
	import { facingModeFromLocalTrack, Track, type TrackProcessor } from 'livekit-client';
	import { computed, ref, useTemplateRef, watch } from 'vue';

	import TrackToggle from '@/components/controls/TrackToggle.vue';
	import ParticipantAvatar from '@/components/participant/ParticipantAvatar.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { usePersistentUserChoices } from '@/composables/usePersistentUserChoices';
	import { usePreviewTracks } from '@/composables/usePreviewTracks';

	import type { CameraMenuSlotProps, MicrophoneMenuSlotProps } from './ControlBar.vue';
	import MediaDeviceMenu from './MediaDeviceMenu.vue';

	export interface PreJoinProps extends LkStyleProps {
		defaults?: Partial<LocalUserChoices>;
		validate?: (values: LocalUserChoices) => boolean;
		debug?: boolean;
		joinLabel?: string;
		micLabel?: string;
		camLabel?: string;
		userLabel?: string;
		persistUserChoices?: boolean;
		videoProcessor?: TrackProcessor<Track.Kind.Video>;
	}

	const props = withDefaults(defineProps<PreJoinProps>(), {
		defaults: () => ({}),
		validate: undefined,
		debug: false,
		joinLabel: 'Join Room',
		micLabel: 'Microphone',
		camLabel: 'Camera',
		userLabel: 'Username',
		persistUserChoices: true,
		videoProcessor: undefined,
	});

	const emits = defineEmits<{
		submit: [values: LocalUserChoices];
		error: [error: Error];
	}>();

	const slots = defineSlots<{
		placeholder?: () => unknown;
		'microphone-menu'?: (props: MicrophoneMenuSlotProps) => unknown;
		'camera-menu'?: (props: CameraMenuSlotProps) => unknown;
	}>();

	const {
		userChoices: initialUserChoices,
		saveAudioInputDeviceId,
		saveAudioInputEnabled,
		saveVideoInputDeviceId,
		saveVideoInputEnabled,
		saveUsername,
	} = usePersistentUserChoices({
		defaults: props.defaults,
		preventSave: !props.persistUserChoices,
		preventLoad: !props.persistUserChoices,
	});
	const initial = initialUserChoices.value;
	const video = useTemplateRef<HTMLVideoElement>('video');
	const styleAttrs = useStyleAttrs(props, () => ['lk-prejoin']);

	const audioEnabled = ref<boolean>(initial.audioEnabled);
	const videoEnabled = ref<boolean>(initial.videoEnabled);
	const audioDeviceId = ref<string>(initial.audioDeviceId);
	const videoDeviceId = ref<string>(initial.videoDeviceId);
	const username = ref<string>(initial.username);

	const { audioTrack, videoTrack } = usePreviewTracks({
		get audio() {
			return audioEnabled.value ? { deviceId: initial.audioDeviceId } : false;
		},
		get video() {
			return videoEnabled.value
				? { deviceId: initial.videoDeviceId, processor: props.videoProcessor }
				: false;
		},
		onError: (error) => emits('error', error),
	});

	const facingMode = computed<string>(() => {
		return videoTrack.value === undefined
			? 'undefined'
			: facingModeFromLocalTrack(videoTrack.value).facingMode;
	});

	const userChoices = computed<LocalUserChoices>(() => {
		return {
			username: username.value,
			videoEnabled: videoEnabled.value,
			videoDeviceId: videoDeviceId.value,
			audioEnabled: audioEnabled.value,
			audioDeviceId: audioDeviceId.value,
		};
	});

	const isValid = computed<boolean>(() => {
		return props.validate === undefined
			? userChoices.value.username !== ''
			: props.validate(userChoices.value);
	});

	function handleSubmit(): void {
		if (isValid.value) {
			emits('submit', userChoices.value);
		}
	}

	watch(audioEnabled, saveAudioInputEnabled);

	watch(videoEnabled, saveVideoInputEnabled);

	watch(audioDeviceId, saveAudioInputDeviceId);

	watch(videoDeviceId, saveVideoInputDeviceId);

	watch(username, saveUsername);

	watch(
		[videoTrack, video],
		([track, element], _previous, onCleanup) => {
			if (track === undefined || element === null) {
				return;
			}

			track.unmute().catch((error: unknown) => {
				emits('error', error instanceof Error ? error : new Error(String(error)));
			});

			track.attach(element);

			onCleanup(() => track.detach(element));
		},
		{ flush: 'post' },
	);
</script>
