<template>
	<div
		v-bind="styleAttrs"
		:data-lk-variation="variation"
	>
		<div
			v-if="visibleControls.microphone"
			class="lk-button-group"
		>
			<TrackToggle
				:source="Track.Source.Microphone"
				:show-icon="showIcon"
				:aria-label="iconLabel(t('device.microphone'))"
				:title="deviceTitle(t('device.microphone'), microphoneName)"
				@change="onMicrophoneChange"
				@device-error="emits('deviceError', { source: Track.Source.Microphone, error: $event })"
			>
				<template v-if="showText">{{ t('device.microphone') }}</template>
			</TrackToggle>
			<div class="lk-button-group-menu">
				<MediaDeviceMenu
					kind="audioinput"
					:aria-label="t('device.chooseMicrophone')"
					@active-device-change="(_kind, deviceId) => saveAudioInputDeviceId(deviceId ?? 'default')"
				>
					<template
						v-if="slots['microphone-menu'] !== undefined"
						#append="{ close }"
					>
						<slot
							name="microphone-menu"
							:track="localMicrophoneTrack"
							:close="close"
						/>
					</template>
				</MediaDeviceMenu>
			</div>
		</div>
		<div
			v-if="visibleControls.camera"
			class="lk-button-group"
		>
			<TrackToggle
				:source="Track.Source.Camera"
				:show-icon="showIcon"
				:aria-label="iconLabel(t('device.camera'))"
				:title="deviceTitle(t('device.camera'), cameraName)"
				@change="onCameraChange"
				@device-error="emits('deviceError', { source: Track.Source.Camera, error: $event })"
			>
				<template v-if="showText">{{ t('device.camera') }}</template>
			</TrackToggle>
			<div class="lk-button-group-menu">
				<MediaDeviceMenu
					kind="videoinput"
					:aria-label="t('device.chooseCamera')"
					@active-device-change="(_kind, deviceId) => saveVideoInputDeviceId(deviceId ?? 'default')"
				>
					<template
						v-if="slots['camera-menu'] !== undefined"
						#append="{ close }"
					>
						<slot
							name="camera-menu"
							:track="localCameraTrack"
							:close="close"
						/>
					</template>
				</MediaDeviceMenu>
			</div>
		</div>
		<div
			v-if="visibleControls.speaker && canSelectAudioOutput"
			class="lk-button-group"
		>
			<AudioOutputToggle
				:show-icon="showIcon"
				:aria-label="iconLabel(t('device.speaker'))"
				:title="deviceTitle(t('device.speaker'), speakerName)"
			>
				<template v-if="showText">{{ t('device.speaker') }}</template>
			</AudioOutputToggle>
			<div class="lk-button-group-menu">
				<MediaDeviceMenu
					kind="audiooutput"
					:aria-label="t('device.chooseSpeaker')"
				/>
			</div>
		</div>
		<AudioOutputToggle
			v-else-if="visibleControls.speaker"
			:show-icon="showIcon"
			:aria-label="iconLabel(t('device.speaker'))"
			:title="iconLabel(t('device.speaker'))"
		>
			<template v-if="showText">{{ t('device.speaker') }}</template>
		</AudioOutputToggle>
		<TrackToggle
			v-if="visibleControls.screenShare && browserSupportsScreenSharing"
			:source="Track.Source.ScreenShare"
			:capture-options="{ audio: true, selfBrowserSurface: 'include' }"
			:show-icon="showIcon"
			:aria-label="iconLabel(screenShareLabel)"
			:title="iconLabel(screenShareLabel)"
			@change="(enabled: boolean) => (isScreenShareEnabled = enabled)"
			@device-error="emits('deviceError', { source: Track.Source.ScreenShare, error: $event })"
		>
			<template v-if="showText">{{ screenShareLabel }}</template>
		</TrackToggle>
		<RaiseHandToggle
			v-if="visibleControls.raiseHand"
			:show-icon="showIcon"
			@error="(error) => emits('raiseHandError', error)"
		>
			<template
				v-if="showText"
				#default="{ isRaised }"
			>
				{{ isRaised ? t('control.lowerHand') : t('control.raiseHand') }}
			</template>
		</RaiseHandToggle>
		<ChatToggle
			v-if="visibleControls.chat"
			:aria-label="iconLabel(t('control.chat'))"
			:title="iconLabel(t('control.chat'))"
		>
			<ChatIcon v-if="showIcon" />
			<template v-if="showText">{{ t('control.chat') }}</template>
		</ChatToggle>
		<SettingsMenuToggle
			v-if="visibleControls.settings"
			:aria-label="iconLabel(t('control.settings'))"
			:title="iconLabel(t('control.settings'))"
		>
			<GearIcon v-if="showIcon" />
			<template v-if="showText">{{ t('control.settings') }}</template>
		</SettingsMenuToggle>
		<DisconnectButton
			v-if="visibleControls.leave"
			:aria-label="iconLabel(t('control.leave'))"
			:title="iconLabel(t('control.leave'))"
		>
			<LeaveIcon v-if="showIcon" />
			<template v-if="showText">{{ t('control.leave') }}</template>
		</DisconnectButton>
		<StartMediaButton />
		<slot />
	</div>
</template>

<script setup lang="ts">
	import { supportsScreenSharing } from '@livekit/components-core';
	import { LocalAudioTrack, LocalVideoTrack, Track } from 'livekit-client';
	import { computed, ref } from 'vue';

	import AudioOutputToggle from '#/components/controls/AudioOutputToggle.vue';
	import ChatToggle from '#/components/controls/ChatToggle.vue';
	import DisconnectButton from '#/components/controls/DisconnectButton.vue';
	import RaiseHandToggle from '#/components/controls/RaiseHandToggle.vue';
	import SettingsMenuToggle from '#/components/controls/SettingsMenuToggle.vue';
	import StartMediaButton from '#/components/controls/StartMediaButton.vue';
	import TrackToggle from '#/components/controls/TrackToggle.vue';
	import ChatIcon from '#/components/icons/ChatIcon.vue';
	import GearIcon from '#/components/icons/GearIcon.vue';
	import LeaveIcon from '#/components/icons/LeaveIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { supportsAudioOutputSelection } from '#/composables/useAudioOutput.ts';
	import { useLocalParticipant } from '#/composables/useLocalParticipant.ts';
	import { useLocalParticipantPermissions } from '#/composables/useLocalParticipantPermissions.ts';
	import { useMediaDeviceSelect } from '#/composables/useMediaDeviceSelect.ts';
	import { usePersistentUserChoices } from '#/composables/usePersistentUserChoices.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import { deviceNameById } from '#/utils/device.utils.ts';

	import MediaDeviceMenu from './MediaDeviceMenu.vue';

	export interface ControlBarControls {
		microphone?: boolean;
		camera?: boolean;
		/** The chat button. It shows only when the token has `canPublishData`. */
		chat?: boolean;
		screenShare?: boolean;
		leave?: boolean;
		settings?: boolean;
		/** The raise hand button. It shows only when the token has `canUpdateOwnMetadata`. */
		raiseHand?: boolean;
		/** The speaker: an output mute toggle and, where the browser can pick one, a speaker menu. */
		speaker?: boolean;
	}

	export interface CameraMenuSlotProps {
		track: LocalVideoTrack | undefined;
		close: () => void;
	}

	export interface MicrophoneMenuSlotProps {
		track: LocalAudioTrack | undefined;
		close: () => void;
	}

	export type ControlBarVariation = 'minimal' | 'verbose' | 'textOnly';

	export interface ControlBarProps extends LkStyleProps {
		variation?: ControlBarVariation;
		controls?: ControlBarControls;
		saveUserChoices?: boolean;
	}

	const props = withDefaults(defineProps<ControlBarProps>(), {
		variation: 'minimal',
		controls: undefined,
		saveUserChoices: true,
	});

	const emits = defineEmits<{
		deviceError: [payload: { source: Track.Source; error: unknown }];
		/** The server did not accept the change of the raised hand, or did not answer. */
		raiseHandError: [error: unknown];
	}>();

	const slots = defineSlots<{
		default?: () => unknown;
		'microphone-menu'?: (props: MicrophoneMenuSlotProps) => unknown;
		'camera-menu'?: (props: CameraMenuSlotProps) => unknown;
	}>();

	const browserSupportsScreenSharing = supportsScreenSharing();
	const canSelectAudioOutput = supportsAudioOutputSelection();

	const { permissions } = useLocalParticipantPermissions({ options: {} });
	const { microphoneTrack, cameraTrack } = useLocalParticipant();
	const {
		saveAudioInputEnabled,
		saveVideoInputEnabled,
		saveAudioInputDeviceId,
		saveVideoInputDeviceId,
	} = usePersistentUserChoices({ preventSave: !props.saveUserChoices });
	const styleAttrs = useStyleAttrs(props, () => ['lk-control-bar']);
	const { t } = useMessages();
	const microphone = useMediaDeviceSelect({ kind: 'audioinput' });
	const camera = useMediaDeviceSelect({ kind: 'videoinput' });
	const speaker = useMediaDeviceSelect({ kind: 'audiooutput' });

	const isScreenShareEnabled = ref<boolean>(false);

	const localMicrophoneTrack = computed<LocalAudioTrack | undefined>(() => {
		const track = microphoneTrack.value?.track;

		return track instanceof LocalAudioTrack ? track : undefined;
	});

	const localCameraTrack = computed<LocalVideoTrack | undefined>(() => {
		const track = cameraTrack.value?.track;

		return track instanceof LocalVideoTrack ? track : undefined;
	});

	const showIcon = computed<boolean>(() => {
		return props.variation !== 'textOnly';
	});

	const showText = computed<boolean>(() => {
		return props.variation !== 'minimal';
	});

	const screenShareLabel = computed<string>(() => {
		return isScreenShareEnabled.value ? t('control.stopScreenShare') : t('control.shareScreen');
	});

	const microphoneName = computed<string | undefined>(() => {
		return deviceNameById(microphone.devices.value, microphone.activeDeviceId.value);
	});

	const cameraName = computed<string | undefined>(() => {
		return deviceNameById(camera.devices.value, camera.activeDeviceId.value);
	});

	const speakerName = computed<string | undefined>(() => {
		return deviceNameById(speaker.devices.value, speaker.activeDeviceId.value);
	});

	function iconLabel(label: string): string | undefined {
		return showText.value ? undefined : label;
	}

	function deviceTitle(label: string, name: string | undefined): string | undefined {
		return name === undefined ? iconLabel(label) : t('device.inUse', { kind: label, name });
	}

	const visibleControls = computed<ControlBarControls>(() => {
		const visible: ControlBarControls = { leave: true, speaker: true, ...props.controls };
		const local = permissions.value;

		if (local === undefined) {
			return {
				...visible,
				camera: false,
				chat: false,
				microphone: false,
				raiseHand: false,
				screenShare: false,
			};
		}

		function canPublish(source: Track.Source): boolean {
			if (local === undefined || !local.canPublish) {
				return false;
			}

			return (
				local.canPublishSources.length === 0 ||
				local.canPublishSources.includes(trackSourceToProtocol(source))
			);
		}

		visible.camera ??= canPublish(Track.Source.Camera);
		visible.microphone ??= canPublish(Track.Source.Microphone);
		visible.screenShare ??= canPublish(Track.Source.ScreenShare);
		visible.chat = visible.chat === true && local.canPublishData;
		visible.raiseHand = visible.raiseHand === true && local.canUpdateMetadata;

		return visible;
	});

	function trackSourceToProtocol(source: Track.Source): number {
		switch (source) {
			case Track.Source.Camera:
				return 1;
			case Track.Source.Microphone:
				return 2;
			case Track.Source.ScreenShare:
				return 3;
			default:
				return 0;
		}
	}

	function onMicrophoneChange(enabled: boolean, isUserInitiated: boolean): void {
		if (isUserInitiated) {
			saveAudioInputEnabled(enabled);
		}
	}

	function onCameraChange(enabled: boolean, isUserInitiated: boolean): void {
		if (isUserInitiated) {
			saveVideoInputEnabled(enabled);
		}
	}
</script>
