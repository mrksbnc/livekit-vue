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
			<VideoQualityMenu
				v-if="settingsButton"
				v-model:receive="receiveQuality"
				v-model:send="sendResolution"
				class="lk-prejoin-settings"
				:aria-label="settingsLabel"
				:title="settingsLabel"
			/>
		</div>
		<div class="lk-button-group-container">
			<div
				class="lk-button-group"
				data-lk-kind="audio"
			>
				<TrackToggle
					:source="Track.Source.Microphone"
					:initial-state="audioEnabled"
					:title="microphoneName"
					@change="(enabled: boolean) => (audioEnabled = enabled)"
				>
					<span class="lk-device-label">{{ microphoneName }}</span>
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
					:title="cameraName"
					@change="(enabled: boolean) => (videoEnabled = enabled)"
				>
					<span class="lk-device-label">{{ cameraName }}</span>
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
			<div
				class="lk-button-group"
				data-lk-kind="audio-output"
			>
				<AudioOutputToggle
					v-model:enabled="audioOutputEnabled"
					:title="speakerName"
				>
					<span class="lk-device-label">{{ speakerName }}</span>
				</AudioOutputToggle>
				<div
					v-if="canSelectAudioOutput"
					class="lk-button-group-menu"
				>
					<MediaDeviceMenu
						kind="audiooutput"
						aria-label="Choose a speaker"
						:initial-selection="audioOutputDeviceId"
						@active-device-change="(_kind, id) => (audioOutputDeviceId = id)"
					/>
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
				<li>Audio Output Enabled: {{ userChoices.audioOutputEnabled }}</li>
				<li>Audio Output Device: {{ userChoices.audioOutputDeviceId }}</li>
				<li>Receive Quality: {{ userChoices.receiveQuality }}</li>
				<li>Send Resolution: {{ userChoices.sendResolution }}</li>
			</ul>
		</template>
	</div>
</template>

<script setup lang="ts">
	import type { LocalUserChoices } from '@livekit/components-core';
	import { useEventListener } from '@vueuse/core';
	import { facingModeFromLocalTrack, Track, type TrackProcessor } from 'livekit-client';
	import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue';

	import AudioOutputToggle from '@/components/controls/AudioOutputToggle.vue';
	import TrackToggle from '@/components/controls/TrackToggle.vue';
	import ParticipantAvatar from '@/components/participant/ParticipantAvatar.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { supportsAudioOutputSelection } from '@/composables/useAudioOutput';
	import { usePersistentUserChoices } from '@/composables/usePersistentUserChoices';
	import { usePreviewTracks } from '@/composables/usePreviewTracks';
	import {
		RECEIVE_QUALITY,
		SEND_RESOLUTION,
		type ReceiveQuality,
		type SendResolution,
	} from '@/composables/useVideoQuality';
	import { deviceName, deviceNameById } from '@/utils/device.utils';

	import type { CameraMenuSlotProps, MicrophoneMenuSlotProps } from './ControlBar.vue';
	import MediaDeviceMenu from './MediaDeviceMenu.vue';
	import VideoQualityMenu from './VideoQualityMenu.vue';

	/** The choices of `PreJoin`: the user choices, the speaker and the video quality. */
	export interface PreJoinChoices extends LocalUserChoices {
		/** Whether the call plays the audio of the others. */
		audioOutputEnabled: boolean;
		/** The speaker, `default` for the speaker of the system. */
		audioOutputDeviceId: string;
		/** The limit for the video of the others. */
		receiveQuality: ReceiveQuality;
		/** The resolution of the camera. */
		sendResolution: SendResolution;
	}

	export interface PreJoinProps extends LkStyleProps {
		defaults?: Partial<PreJoinChoices>;
		validate?: (values: PreJoinChoices) => boolean;
		debug?: boolean;
		joinLabel?: string;
		micLabel?: string;
		camLabel?: string;
		speakerLabel?: string;
		userLabel?: string;
		settingsLabel?: string;
		/** Shows the settings button on the preview, for the video quality. */
		settingsButton?: boolean;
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
		speakerLabel: 'Speaker',
		userLabel: 'Username',
		settingsLabel: 'Settings',
		settingsButton: true,
		persistUserChoices: true,
		videoProcessor: undefined,
	});

	const emits = defineEmits<{
		submit: [values: PreJoinChoices];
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
	const audioOutputEnabled = ref<boolean>(props.defaults.audioOutputEnabled ?? true);
	const audioOutputDeviceId = ref<string>(props.defaults.audioOutputDeviceId ?? 'default');
	const receiveQuality = ref<ReceiveQuality>(props.defaults.receiveQuality ?? RECEIVE_QUALITY.AUTO);
	const sendResolution = ref<SendResolution>(props.defaults.sendResolution ?? SEND_RESOLUTION.AUTO);
	const devices = shallowRef<MediaDeviceInfo[]>([]);
	const canSelectAudioOutput = supportsAudioOutputSelection();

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

	const userChoices = computed<PreJoinChoices>(() => {
		return {
			username: username.value,
			videoEnabled: videoEnabled.value,
			videoDeviceId: videoDeviceId.value,
			audioEnabled: audioEnabled.value,
			audioDeviceId: audioDeviceId.value,
			audioOutputEnabled: audioOutputEnabled.value,
			audioOutputDeviceId: audioOutputDeviceId.value,
			receiveQuality: receiveQuality.value,
			sendResolution: sendResolution.value,
		};
	});

	// A device id changes once its track runs on the new device, so the label of the track names it.
	const microphoneName = computed<string>(() => {
		const listed = deviceNameById(kindOf('audioinput'), audioDeviceId.value);

		return deviceName(audioTrack.value?.mediaStreamTrack.label) ?? listed ?? props.micLabel;
	});

	const cameraName = computed<string>(() => {
		const listed = deviceNameById(kindOf('videoinput'), videoDeviceId.value);

		return deviceName(videoTrack.value?.mediaStreamTrack.label) ?? listed ?? props.camLabel;
	});

	const speakerName = computed<string>(() => {
		return deviceNameById(kindOf('audiooutput'), audioOutputDeviceId.value) ?? props.speakerLabel;
	});

	function kindOf(kind: MediaDeviceKind): MediaDeviceInfo[] {
		return devices.value.filter((device) => device.kind === kind);
	}

	// The browser names its devices once it may use one, so the list is read again after a preview
	// track starts.
	function refreshDevices(): void {
		if (typeof navigator === 'undefined' || navigator.mediaDevices === undefined) {
			return;
		}

		navigator.mediaDevices.enumerateDevices().then(
			(list) => {
				devices.value = list;
			},
			(error: unknown) => {
				emits('error', error instanceof Error ? error : new Error(String(error)));
			},
		);
	}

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

	watch([audioTrack, videoTrack, audioDeviceId, videoDeviceId], refreshDevices, {
		immediate: true,
	});

	useEventListener(
		() => (typeof navigator === 'undefined' ? undefined : navigator.mediaDevices),
		'devicechange',
		refreshDevices,
	);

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
