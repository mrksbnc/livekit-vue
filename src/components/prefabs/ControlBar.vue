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
				@change="onMicrophoneChange"
				@device-error="emits('deviceError', { source: Track.Source.Microphone, error: $event })"
			>
				<template v-if="showText">Microphone</template>
			</TrackToggle>
			<div class="lk-button-group-menu">
				<MediaDeviceMenu
					kind="audioinput"
					aria-label="Choose a microphone"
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
				@change="onCameraChange"
				@device-error="emits('deviceError', { source: Track.Source.Camera, error: $event })"
			>
				<template v-if="showText">Camera</template>
			</TrackToggle>
			<div class="lk-button-group-menu">
				<MediaDeviceMenu
					kind="videoinput"
					aria-label="Choose a camera"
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
		<TrackToggle
			v-if="visibleControls.screenShare && browserSupportsScreenSharing"
			:source="Track.Source.ScreenShare"
			:capture-options="{ audio: true, selfBrowserSurface: 'include' }"
			:show-icon="showIcon"
			@change="(enabled: boolean) => (isScreenShareEnabled = enabled)"
			@device-error="emits('deviceError', { source: Track.Source.ScreenShare, error: $event })"
		>
			<template v-if="showText">
				{{ isScreenShareEnabled ? 'Stop screen share' : 'Share screen' }}
			</template>
		</TrackToggle>
		<ChatToggle v-if="visibleControls.chat">
			<ChatIcon v-if="showIcon" />
			<template v-if="showText">Chat</template>
		</ChatToggle>
		<SettingsMenuToggle v-if="visibleControls.settings">
			<GearIcon v-if="showIcon" />
			<template v-if="showText">Settings</template>
		</SettingsMenuToggle>
		<DisconnectButton v-if="visibleControls.leave">
			<LeaveIcon v-if="showIcon" />
			<template v-if="showText">Leave</template>
		</DisconnectButton>
		<StartMediaButton />
		<slot />
	</div>
</template>

<script setup lang="ts">
	import { supportsScreenSharing } from '@livekit/components-core';
	import { useMediaQuery } from '@vueuse/core';
	import { LocalAudioTrack, LocalVideoTrack, Track } from 'livekit-client';
	import { computed, ref } from 'vue';

	import ChatToggle from '@/components/controls/ChatToggle.vue';
	import DisconnectButton from '@/components/controls/DisconnectButton.vue';
	import SettingsMenuToggle from '@/components/controls/SettingsMenuToggle.vue';
	import StartMediaButton from '@/components/controls/StartMediaButton.vue';
	import TrackToggle from '@/components/controls/TrackToggle.vue';
	import ChatIcon from '@/components/icons/ChatIcon.vue';
	import GearIcon from '@/components/icons/GearIcon.vue';
	import LeaveIcon from '@/components/icons/LeaveIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useLocalParticipant } from '@/composables/useLocalParticipant';
	import { useLocalParticipantPermissions } from '@/composables/useLocalParticipantPermissions';
	import { usePersistentUserChoices } from '@/composables/usePersistentUserChoices';
	import { useMaybeLayoutContext } from '@/context/layout.context';

	import MediaDeviceMenu from './MediaDeviceMenu.vue';

	export interface ControlBarControls {
		microphone?: boolean;
		camera?: boolean;
		chat?: boolean;
		screenShare?: boolean;
		leave?: boolean;
		settings?: boolean;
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
		variation: undefined,
		controls: undefined,
		saveUserChoices: true,
	});

	const emits = defineEmits<{ deviceError: [payload: { source: Track.Source; error: unknown }] }>();

	const slots = defineSlots<{
		default?: () => unknown;
		'microphone-menu'?: (props: MicrophoneMenuSlotProps) => unknown;
		'camera-menu'?: (props: CameraMenuSlotProps) => unknown;
	}>();

	const browserSupportsScreenSharing = supportsScreenSharing();

	const layout = useMaybeLayoutContext();
	const { permissions } = useLocalParticipantPermissions({ options: {} });
	const { microphoneTrack, cameraTrack } = useLocalParticipant();
	const {
		saveAudioInputEnabled,
		saveVideoInputEnabled,
		saveAudioInputDeviceId,
		saveVideoInputDeviceId,
	} = usePersistentUserChoices({ preventSave: !props.saveUserChoices });
	const styleAttrs = useStyleAttrs(props, () => ['lk-control-bar']);

	const isScreenShareEnabled = ref<boolean>(false);

	const localMicrophoneTrack = computed<LocalAudioTrack | undefined>(() => {
		const track = microphoneTrack.value?.track;

		return track instanceof LocalAudioTrack ? track : undefined;
	});

	const localCameraTrack = computed<LocalVideoTrack | undefined>(() => {
		const track = cameraTrack.value?.track;

		return track instanceof LocalVideoTrack ? track : undefined;
	});

	const isChatOpen = computed<boolean>(() => {
		return layout?.value.widget.state.value.showChat === true;
	});

	const isTooLittleSpace = useMediaQuery(() => `(max-width: ${isChatOpen.value ? 1000 : 760}px)`);

	const variation = computed<ControlBarVariation>(() => {
		return props.variation ?? (isTooLittleSpace.value ? 'minimal' : 'verbose');
	});

	const showIcon = computed<boolean>(() => {
		return variation.value !== 'textOnly';
	});

	const showText = computed<boolean>(() => {
		return variation.value !== 'minimal';
	});

	const visibleControls = computed<ControlBarControls>(() => {
		const visible: ControlBarControls = { leave: true, ...props.controls };
		const local = permissions.value;

		if (local === undefined) {
			return { ...visible, camera: false, chat: false, microphone: false, screenShare: false };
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
		visible.chat ??= local.canPublishData && props.controls?.chat;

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
