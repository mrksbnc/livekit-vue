<template>
	<div v-bind="styleAttrs">
		<div
			v-if="visibleControls.microphone"
			class="lk-button-group"
		>
			<TrackToggle
				:source="Track.Source.Microphone"
				:show-icon="false"
				:aria-label="t('device.microphone')"
				@change="onMicrophoneChange"
				@device-error="emits('deviceError', { source: Track.Source.Microphone, error: $event })"
			>
				<BarVisualizer
					:track-ref="microphoneTrackRef"
					:bar-count="7"
					:options="{ minHeight: 5 }"
				/>
			</TrackToggle>
			<div class="lk-button-group-menu">
				<MediaDeviceMenu
					kind="audioinput"
					:aria-label="t('device.chooseMicrophone')"
					@active-device-change="(_kind, deviceId) => saveAudioInputDeviceId(deviceId ?? 'default')"
				/>
			</div>
		</div>
		<DisconnectButton v-if="visibleControls.leave">{{ t('control.disconnect') }}</DisconnectButton>
		<StartMediaButton />
		<slot />
	</div>
</template>

<script setup lang="ts">
	import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { Track } from 'livekit-client';
	import { computed } from 'vue';

	import DisconnectButton from '#/components/controls/DisconnectButton.vue';
	import StartMediaButton from '#/components/controls/StartMediaButton.vue';
	import TrackToggle from '#/components/controls/TrackToggle.vue';
	import BarVisualizer from '#/components/participant/BarVisualizer.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useLocalParticipant } from '#/composables/useLocalParticipant.ts';
	import { useLocalParticipantPermissions } from '#/composables/useLocalParticipantPermissions.ts';
	import { usePersistentUserChoices } from '#/composables/usePersistentUserChoices.ts';
	import { useMessages } from '#/context/messages.context.ts';

	import MediaDeviceMenu from './MediaDeviceMenu.vue';

	export interface VoiceAssistantControlBarControls {
		microphone?: boolean;
		leave?: boolean;
	}

	export interface VoiceAssistantControlBarProps extends LkStyleProps {
		controls?: VoiceAssistantControlBarControls;
		saveUserChoices?: boolean;
	}

	export interface VoiceAssistantControlBarDeviceError {
		source: Track.Source;
		error: unknown;
	}

	const props = withDefaults(defineProps<VoiceAssistantControlBarProps>(), {
		controls: undefined,
		saveUserChoices: true,
	});

	const emits = defineEmits<{ deviceError: [payload: VoiceAssistantControlBarDeviceError] }>();

	defineSlots<{
		default?: () => unknown;
	}>();

	const { localParticipant, microphoneTrack } = useLocalParticipant();
	const { permissions } = useLocalParticipantPermissions({ options: {} });
	const { saveAudioInputEnabled, saveAudioInputDeviceId } = usePersistentUserChoices({
		preventSave: !props.saveUserChoices,
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-agent-control-bar']);
	const { t } = useMessages();

	const microphoneTrackRef = computed<TrackReferenceOrPlaceholder | undefined>(() => {
		if (localParticipant.value === undefined) {
			return undefined;
		}

		const trackRef: TrackReferenceOrPlaceholder = {
			participant: localParticipant.value,
			source: Track.Source.Microphone,
			publication: microphoneTrack.value,
		};

		return trackRef;
	});

	const visibleControls = computed<VoiceAssistantControlBarControls>(() => {
		const visible: VoiceAssistantControlBarControls = {
			leave: true,
			microphone: true,
			...props.controls,
		};

		return {
			...visible,
			microphone: visible.microphone === true && permissions.value?.canPublish === true,
		};
	});

	function onMicrophoneChange(enabled: boolean, isUserInitiated: boolean): void {
		if (isUserInitiated) {
			saveAudioInputEnabled(enabled);
		}
	}
</script>
