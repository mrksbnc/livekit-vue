<script setup lang="ts">
import ChatToggle from '@/components/controls/ChatToggle.vue';
import DisconnectButton from '@/components/controls/DisconnectButton.vue';
import SettingsMenuToggle from '@/components/controls/SettingsMenuToggle.vue';
import StartMediaButton from '@/components/controls/StartMediaButton.vue';
import TrackToggle from '@/components/controls/TrackToggle.vue';
import ChatIcon from '@/components/icons/ChatIcon.vue';
import GearIcon from '@/components/icons/GearIcon.vue';
import LeaveIcon from '@/components/icons/LeaveIcon.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useLocalParticipantPermissions } from '@/composables/useLocalParticipantPermissions';
import { usePersistentUserChoices } from '@/composables/usePersistentUserChoices';
import { useMaybeLayoutContext } from '@/context/layout.context';
import { supportsScreenSharing } from '@livekit/components-core';
import { useMediaQuery } from '@vueuse/core';
import { Track } from 'livekit-client';
import { computed, ref } from 'vue';
import MediaDeviceMenu from './MediaDeviceMenu.vue';

export type ControlBarControls = {
  microphone?: boolean;
  camera?: boolean;
  chat?: boolean;
  screenShare?: boolean;
  leave?: boolean;
  settings?: boolean;
};

export type ControlBarVariation = 'minimal' | 'verbose' | 'textOnly';

export type ControlBarProps = LkStyleProps & {
  /** Icons only, icons and text, or text only. Defaults by the space available. */
  variation?: ControlBarVariation;
  /** The controls to show. Unset controls follow the local participant's permissions. */
  controls?: ControlBarControls;
  /** Saves the device choices, so the user gets them back on rejoin. Defaults to true. */
  saveUserChoices?: boolean;
};

const props = withDefaults(defineProps<ControlBarProps>(), {
  variation: undefined,
  controls: undefined,
  saveUserChoices: true,
});

const emit = defineEmits<{ deviceError: [payload: { source: Track.Source; error: unknown }] }>();

defineSlots<{
  /** Extra controls, rendered after the built-in ones. */
  default?: () => unknown;
}>();

// Maps a source to the protocol's TrackSource number, without importing the protocol package.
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

const layout = useMaybeLayoutContext();
const isChatOpen = computed<boolean>(() => !!layout?.value.widget.state.value.showChat);
const isTooLittleSpace = useMediaQuery(() => `(max-width: ${isChatOpen.value ? 1000 : 760}px)`);

const variation = computed<ControlBarVariation>(
  () => props.variation ?? (isTooLittleSpace.value ? 'minimal' : 'verbose'),
);
const showIcon = computed<boolean>(() => variation.value !== 'textOnly');
const showText = computed<boolean>(() => variation.value !== 'minimal');

const { permissions } = useLocalParticipantPermissions({ options: {} });

const visibleControls = computed<ControlBarControls>(() => {
  const visible: ControlBarControls = { leave: true, ...props.controls };
  const local = permissions.value;
  if (!local) {
    return { ...visible, camera: false, chat: false, microphone: false, screenShare: false };
  }
  const canPublish = (source: Track.Source): boolean =>
    local.canPublish &&
    (local.canPublishSources.length === 0 ||
      local.canPublishSources.includes(trackSourceToProtocol(source)));
  visible.camera ??= canPublish(Track.Source.Camera);
  visible.microphone ??= canPublish(Track.Source.Microphone);
  visible.screenShare ??= canPublish(Track.Source.ScreenShare);
  visible.chat ??= local.canPublishData && props.controls?.chat;
  return visible;
});

const browserSupportsScreenSharing = supportsScreenSharing();
const isScreenShareEnabled = ref<boolean>(false);

const {
  saveAudioInputEnabled,
  saveVideoInputEnabled,
  saveAudioInputDeviceId,
  saveVideoInputDeviceId,
} = usePersistentUserChoices({ preventSave: !props.saveUserChoices });

function onMicrophoneChange(enabled: boolean, isUserInitiated: boolean): void {
  if (isUserInitiated) saveAudioInputEnabled(enabled);
}

function onCameraChange(enabled: boolean, isUserInitiated: boolean): void {
  if (isUserInitiated) saveVideoInputEnabled(enabled);
}

const styleAttrs = useStyleAttrs(props, () => ['lk-control-bar']);
</script>

<template>
  <div v-bind="styleAttrs" :data-lk-variation="variation">
    <div v-if="visibleControls.microphone" class="lk-button-group">
      <TrackToggle
        :source="Track.Source.Microphone"
        :show-icon="showIcon"
        @change="onMicrophoneChange"
        @device-error="emit('deviceError', { source: Track.Source.Microphone, error: $event })"
      >
        <template v-if="showText">Microphone</template>
      </TrackToggle>
      <div class="lk-button-group-menu">
        <MediaDeviceMenu
          kind="audioinput"
          aria-label="Choose a microphone"
          @active-device-change="(_kind, deviceId) => saveAudioInputDeviceId(deviceId ?? 'default')"
        />
      </div>
    </div>
    <div v-if="visibleControls.camera" class="lk-button-group">
      <TrackToggle
        :source="Track.Source.Camera"
        :show-icon="showIcon"
        @change="onCameraChange"
        @device-error="emit('deviceError', { source: Track.Source.Camera, error: $event })"
      >
        <template v-if="showText">Camera</template>
      </TrackToggle>
      <div class="lk-button-group-menu">
        <MediaDeviceMenu
          kind="videoinput"
          aria-label="Choose a camera"
          @active-device-change="(_kind, deviceId) => saveVideoInputDeviceId(deviceId ?? 'default')"
        />
      </div>
    </div>
    <TrackToggle
      v-if="visibleControls.screenShare && browserSupportsScreenSharing"
      :source="Track.Source.ScreenShare"
      :capture-options="{ audio: true, selfBrowserSurface: 'include' }"
      :show-icon="showIcon"
      @change="(enabled: boolean) => (isScreenShareEnabled = enabled)"
      @device-error="emit('deviceError', { source: Track.Source.ScreenShare, error: $event })"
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
